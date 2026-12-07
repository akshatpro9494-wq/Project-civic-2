import heroInfrastructureImg from './images/civic_hero_infrastructure_1796622589741.jpg';
import educationLearningImg from './images/civic_education_learning_1796622590142.jpg';
import healthcareAwarenessImg from './images/civic_healthcare_awareness_1796622590251.jpg';
import communityWelfareImg from './images/civic_community_welfare_1796622590907.jpg';
import urbanDevelopmentImg from './images/civic_urban_development_1796622590911.jpg';
import digitalServicesImg from './images/civic_digital_services_1796622592138.jpg';

export interface EditorialMediaAsset {
  src: string;
  width: number;
  height: number;
}

export const EDITORIAL_MEDIA = {
  heroInfrastructure: {
    src: heroInfrastructureImg,
    width: 1408,
    height: 768,
  },
  educationLearning: {
    src: educationLearningImg,
    width: 1280,
    height: 960,
  },
  healthcareAwareness: {
    src: healthcareAwarenessImg,
    width: 1280,
    height: 960,
  },
  communityWelfare: {
    src: communityWelfareImg,
    width: 1280,
    height: 960,
  },
  urbanDevelopment: {
    src: urbanDevelopmentImg,
    width: 1408,
    height: 768,
  },
  digitalServices: {
    src: digitalServicesImg,
    width: 1280,
    height: 960,
  },
} as const satisfies Record<string, EditorialMediaAsset>;
