import type { Request } from 'express';

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  burstWindowMs: number;
  burstMax: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  timestamps: number[];
  lastSeen: number;
}

const MAX_BUCKETS = 2000;
const rateBuckets = new Map<string, BucketEntry>();

function pruneBuckets(now: number, maxWindowMs: number) {
  if (rateBuckets.size <= MAX_BUCKETS) {
    return;
  }

  // First remove expired entries
  for (const [key, entry] of rateBuckets.entries()) {
    if (now - entry.lastSeen >= maxWindowMs) {
      rateBuckets.delete(key);
    }
  }

  // Evict oldest entries if still above capacity
  if (rateBuckets.size > MAX_BUCKETS) {
    const overflow = rateBuckets.size - MAX_BUCKETS;
    let removed = 0;
    for (const key of rateBuckets.keys()) {
      rateBuckets.delete(key);
      removed += 1;
      if (removed >= overflow) break;
    }
  }
}

/**
 * Resolves the caller's edge-forwarded IP cleanly under Vercel and reverse proxies.
 */
export function resolveClientIp(req: Request): string {
  const vercelForwarded = req.headers['x-vercel-forwarded-for'];
  if (typeof vercelForwarded === 'string' && vercelForwarded.trim()) {
    return vercelForwarded.split(',')[0].trim();
  }

  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }

  const forwardedFor = req.headers['x-forwarded-for'];
  if (typeof forwardedFor === 'string' && forwardedFor.trim()) {
    return forwardedFor.split(',')[0].trim();
  }

  return req.ip || req.socket.remoteAddress || 'unknown';
}

/**
 * Bounded per-instance sliding-window & burst rate limiter tailored for serverless execution.
 * Enforces short-window burst protection in warm containers without unbounded memory growth.
 */
export function checkServerlessRateLimit(
  key: string,
  config: RateLimitConfig,
): RateLimitResult {
  const now = Date.now();
  pruneBuckets(now, config.windowMs);

  const existing = rateBuckets.get(key);
  const recent = existing
    ? existing.timestamps.filter((ts) => now - ts < config.windowMs)
    : [];

  const burstRecent = recent.filter((ts) => now - ts < config.burstWindowMs);

  if (burstRecent.length >= config.burstMax) {
    const oldestBurst = burstRecent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((config.burstWindowMs - (now - oldestBurst)) / 1000),
    );
    rateBuckets.set(key, { timestamps: recent, lastSeen: now });
    return {
      allowed: false,
      limit: config.maxRequests,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  if (recent.length >= config.maxRequests) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((config.windowMs - (now - oldest)) / 1000),
    );
    rateBuckets.set(key, { timestamps: recent, lastSeen: now });
    return {
      allowed: false,
      limit: config.maxRequests,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  // Refresh insertion order for LRU behavior
  rateBuckets.delete(key);
  rateBuckets.set(key, { timestamps: recent, lastSeen: now });

  return {
    allowed: true,
    limit: config.maxRequests,
    remaining: Math.max(0, config.maxRequests - recent.length),
    retryAfterSeconds: 0,
  };
}


// Atomic shared limit across all Vercel instances. Hash caller identifiers before storage.
export async function checkDistributedRateLimit(key: string, config: RateLimitConfig): Promise<RateLimitResult> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    if (process.env.VERCEL) throw new Error('Shared rate limiter not configured');
    return checkServerlessRateLimit(key, config);
  }
  const {createHash,randomUUID}=await import('node:crypto');
  const bucket='civic:rate:'+createHash('sha256').update(key).digest('hex');
  const now=Date.now();
  const script=`
local k=KEYS[1]
local now=tonumber(ARGV[1])
local window=tonumber(ARGV[2])
local cap=tonumber(ARGV[3])
local burstWindow=tonumber(ARGV[4])
local burstCap=tonumber(ARGV[5])
redis.call('ZREMRANGEBYSCORE',k,'-inf',now-window)
local total=redis.call('ZCARD',k)
local burst=redis.call('ZCOUNT',k,'('..(now-burstWindow),'+inf')
if total>=cap or burst>=burstCap then return {0,0} end
redis.call('ZADD',k,now,ARGV[6])
redis.call('PEXPIRE',k,window)
return {1,cap-total-1}
`;
  const response=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(['EVAL',script,1,bucket,now,config.windowMs,config.maxRequests,config.burstWindowMs,config.burstMax,randomUUID()]),signal:AbortSignal.timeout(3500)});
  if(!response.ok)throw new Error('Shared rate limiter unavailable');
  const data=await response.json() as {result?:number[];error?:string};
  if(!Array.isArray(data.result)||data.result.length!==2)throw new Error('Shared rate limiter response invalid');
  return {allowed:data.result[0]===1,limit:config.maxRequests,remaining:Math.max(0,data.result[1]),retryAfterSeconds:data.result[0]===1?0:Math.ceil(config.burstWindowMs/1000)};
}
