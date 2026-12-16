import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { AssistantService } from './assistant.service.js';

describe('AssistantService', () => {
  let service: AssistantService;
  let configValues: Record<string, string | undefined>;
  const config = {
    get: vi.fn((name: string) => configValues[name]),
  };
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(async () => {
    vi.clearAllMocks();
    configValues = {
      OPENAI_API_KEY: 'test-key',
      OPENAI_MODEL: 'gpt-4.1-mini',
    };
    vi.stubGlobal('fetch', fetchMock);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AssistantService,
        { provide: ConfigService, useValue: config },
      ],
    }).compile();
    service = module.get(AssistantService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends bounded documentation-only chat context and returns the model answer', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          output: [
            {
              type: 'message',
              content: [{ type: 'output_text', text: 'Ouvrez Incidents.' }],
            },
          ],
        }),
        { status: 200 },
      ),
    );

    await expect(
      service.reply({
        message: 'Comment déclarer une panne ?',
        history: [{ role: 'user', content: 'Bonjour' }],
      }),
    ).resolves.toEqual({ answer: 'Ouvrez Incidents.' });

    const [url, options] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('https://api.openai.com/v1/responses');
    expect(new Headers(options?.headers).get('Authorization')).toBe(
      'Bearer test-key',
    );
    const body = JSON.parse(
      typeof options?.body === 'string' ? options.body : '',
    ) as {
      model: string;
      instructions: string;
      input: OpenAIInputMessage[];
      max_output_tokens: number;
      store: boolean;
    };
    expect(body).toMatchObject({
      model: 'gpt-4.1-mini',
      max_output_tokens: 700,
      store: false,
    });
    expect(body.instructions).toContain('Tu ne peux ni consulter les enregistrements');
    expect(body.input).toEqual([
      { role: 'user', content: 'Bonjour' },
      { role: 'user', content: 'Comment déclarer une panne ?' },
    ]);
  });

  it('reports missing OpenAI configuration without making a network request', async () => {
    configValues.OPENAI_API_KEY = '';

    await expect(
      service.reply({ message: 'Comment déclarer un incident ?' }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects whitespace-only questions', async () => {
    await expect(
      service.reply({ message: '   ' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not expose upstream error details to the client', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ error: { message: 'sensitive upstream detail' } }),
        { status: 401 },
      ),
    );

    await expect(
      service.reply({ message: 'Comment déclarer un incident ?' }),
    ).rejects.toMatchObject({
      status: 503,
      message: expect.not.stringContaining('sensitive upstream detail'),
    });
  });
});

type OpenAIInputMessage = {
  role: 'user' | 'assistant';
  content: string;
};
