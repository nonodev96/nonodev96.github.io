import type { ToolKey_t } from '@app/portfolio/i18n/lang';
import { GROUPS } from '@app/portfolio/pages/tools/encoder/encoder';
import { CHAR_SETS } from '@app/portfolio/pages/tools/password/password';
import type { QrEcc_t } from '@app/portfolio/pages/tools/qr/qr';
import { MAX_ESTIMATE } from '@app/services/pomodoro/pomodoro-tasks.service';

export interface ListedTool_t {
  name: string;
  /** La página de la herramienta. Se abre al usarla. */
  page: ToolKey_t;
  /** En inglés, como el resto de textos que solo leen los agentes. */
  description: string;
  /** JSON Schema de los argumentos. */
  inputSchema: object;
}

const color = {
  type: 'string',
  description: 'Hex color, for example #4b5563.'
};

/**
 * Las herramientas de /herramientas que puede usar un agente desde cualquier
 * página. Lo que hace cada una está en su página, con pageTool().
 */
export const TOOL_LIST: ListedTool_t[] = [
  {
    name: 'check_color_contrast',
    page: 'contrast',
    description:
      'Calculate the WCAG 2.2 contrast ratio between a text color and a background color, and tell which AA and AAA criteria it meets. The page shows the result too.',
    inputSchema: {
      type: 'object',
      properties: { foreground: color, background: color },
      required: ['foreground', 'background']
    }
  },
  {
    name: 'create_qr_code',
    page: 'qr',
    description:
      'Show a QR code with a text or URL. The person can then download it as SVG or PNG.',
    inputSchema: {
      type: 'object',
      properties: {
        text: {
          type: 'string',
          description: 'Text or URL to store in the code.'
        },
        errorCorrection: {
          type: 'string',
          enum: ['L', 'M', 'Q', 'H'] satisfies QrEcc_t[],
          description: 'Error correction level, from L (lowest) to H (highest).'
        }
      },
      required: ['text']
    }
  },
  {
    name: 'generate_password',
    page: 'password',
    description:
      'Generate a random password with the given options. The password is only shown on the page, for the person to copy: it is not returned.',
    inputSchema: {
      type: 'object',
      properties: {
        length: { type: 'integer', minimum: 8, maximum: 64 },
        characters: {
          type: 'array',
          items: { type: 'string', enum: Object.keys(CHAR_SETS) },
          minItems: 1,
          description: 'Kinds of characters to use. All of them by default.'
        },
        avoidAmbiguous: {
          type: 'boolean',
          description:
            'Leave out characters that look alike, such as l, 1, O and 0.'
        }
      }
    }
  },
  {
    name: 'encode_text',
    page: 'encoder',
    description:
      'Encode, decode, encrypt with a classic cipher or hash a text. The page shows the result too. Hashes and HMAC only work with direction "encode", and JWT only with "decode".',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string' },
        algorithm: {
          type: 'string',
          enum: GROUPS.flatMap((group): string[] => [...group.items])
        },
        direction: { type: 'string', enum: ['encode', 'decode'] },
        key: { type: 'string', description: 'Key for vigenere, xor and hmac.' },
        shift: {
          type: 'integer',
          description: 'Shift for caesar, 3 by default.'
        }
      },
      required: ['text', 'algorithm']
    }
  },
  {
    name: 'control_pomodoro',
    page: 'pomodoro',
    description:
      'Start, pause, reset or skip the Pomodoro timer, and return its state. Use "status" to only read it.',
    inputSchema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['status', 'start', 'pause', 'reset', 'skip']
        }
      },
      required: ['action']
    }
  },
  {
    name: 'add_pomodoro_task',
    page: 'pomodoro',
    description:
      'Add a task to the Pomodoro list. It is stored only in this browser.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', maxLength: 200 },
        estimate: {
          type: 'integer',
          minimum: 1,
          maximum: MAX_ESTIMATE,
          description: 'Estimated pomodoros, 1 by default.'
        },
        project: { type: 'string', maxLength: 100 },
        note: { type: 'string', maxLength: 2000 }
      },
      required: ['title']
    }
  }
];
