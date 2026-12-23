import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AIProjectClient } from '@azure/ai-projects';
import { DefaultAzureCredential } from '@azure/identity';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly projectClient: AIProjectClient;
  private readonly agentName: string;

  constructor(private readonly configService: ConfigService) {
    const endpoint = this.configService.getOrThrow<string>(
      'FOUNDRY_PROJECT_ENDPOINT',
    );

    this.agentName = this.configService.getOrThrow<string>(
      'FOUNDRY_AGENT_NAME',
    );

    this.projectClient = new AIProjectClient(
      endpoint,
      new DefaultAzureCredential(),
    );
  }

  async chat(message: string) {
    const openai = this.projectClient.getOpenAIClient();

    try {
      const response = await openai.responses.create(
        {
          input: message,
        },
        {
          body: {
            agent_reference: {
              name: this.agentName,
              type: 'agent_reference',
            },
          },
        },
      );

      return {
        answer:
          response.output_text ??
          'No text response received from the agent.',
      };
    } catch (error) {
      this.logger.error(
        'Foundry agent request failed',
        error instanceof Error ? error.message : String(error),
      );

      throw new ServiceUnavailableException(
        'Unable to communicate with NedAssist AI.',
      );
    }
  }
}