export class IntegrationUnavailableError extends Error {
  public readonly serviceName: string;

  constructor(serviceName: string, message?: string) {
    super(
      message ??
        `${serviceName} is not configured in Stage 1. Connect this integration in Google AI Studio.`,
    );
    this.name = 'IntegrationUnavailableError';
    this.serviceName = serviceName;
  }
}

export interface ServiceAvailability {
  configured: boolean;
  stageNote: string;
}
