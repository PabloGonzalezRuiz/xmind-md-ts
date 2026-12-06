#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import process from 'node:process';

import {
  applicationVersion,
  parseMarkdownWithDiagnostics,
  serializeIrJson,
  validateIrDocumentComplete,
  exportXMindFile,
  XMindExportError,
  exportSvgFile,
  SvgExportError,
} from '../node-api.js';
import type { IrDocument } from '../../spec/ir-v1.types.js';

type Command = 'parse' | 'validate' | 'export';
type InputFormat = 'markdown' | 'json';
type Options = {
  command: Command;
  input: string;
  output?: string;
  mode: 'compatible' | 'strict';
  inputFormat?: InputFormat;
  format: 'json' | 'xmind' | 'svg';
  exportMode: 'strict' | 'compatible';
  assetRoot?: string;
};

const EXIT = { success: 0, invalid: 1, usage: 2, internal: 3 } as const;

type DiagnosticPhase =
  | 'arguments'
  | 'input.read'
  | 'input.parse'
  | 'ir.validate'
  | 'output.prepare'
  | 'output.serialize'
  | 'output.write'
  | 'xmind.export'
  | 'svg.export';
type DiagnosticEvent = {
  phase: DiagnosticPhase;
  outcome: 'start' | 'ok' | 'error';
  elapsedMs: number;
  code?: string;
};
const diagnosticEvents: DiagnosticEvent[] = [];
const diagnosticStart = Date.now();
let diagnosticJson = false;
let activePhase: DiagnosticPhase | undefined;
function diagnosticEvent(
  phase: DiagnosticPhase,
  outcome: DiagnosticEvent['outcome'],
  code?: string,
): void {
  if (!diagnosticJson) return;
  diagnosticEvents.push({
    phase,
    outcome,
    elapsedMs: Math.max(0, Math.round((Date.now() - diagnosticStart) / 100) * 100),
    ...(code ? { code } : {}),
  });
}
function stage(phase: DiagnosticPhase): void {
  if (activePhase) diagnosticEvent(activePhase, 'ok');
  activePhase = phase;
  diagnosticEvent(phase, 'start');
}
function humanDiagnostic(message: string): void {
  if (!diagnosticJson) process.stderr.write(message);
}
function finishDiagnostic(code?: string): void {
  if (!diagnosticJson) return;
  if (activePhase) diagnosticEvent(activePhase, code ? 'error' : 'ok', code);
  const revision = process.env.GITHUB_SHA;
  process.stderr.write(
    JSON.stringify({
      schemaVersion: 1,
      tool: 'xmind-md-ts',
      version: applicationVersion,
      revision: revision && /^[a-f0-9]{40}$/.test(revision) ? revision : 'local',
      events: diagnosticEvents,
    }) + '\n',
  );
}

class UsageError extends Error {}
class InputError extends Error {}
class IoError extends Error {}

const HELP = `xmind-md ${applicationVersion}

Uso:
  xmind-md parse <archivo.md> [--output <archivo.json>] [--mode compatible|strict]
  xmind-md validate <archivo.md|archivo.json> [--input-format markdown|json] [--mode compatible|strict]
  xmind-md export <archivo.md|archivo.json> [--output <archivo.json>] [--format json|xmind|svg] [--export-mode strict|compatible]
  xmind-md --help
  xmind-md --version

Opciones:
  -o, --output       Archivo de salida. Si se omite, JSON va a stdout; XMind y SVG se guardan junto a la entrada.
  --mode             Modo del parser Markdown: compatible (por defecto) o strict.
  --input-format     Formato de entrada para stdin o para forzar la detección: markdown o json.
  --format           Formato de exportación: json (por defecto), xmind o svg.\n  --export-mode      Política XMind/SVG: strict (por defecto) o compatible (permite pérdidas diagnosticadas).
  --asset-root       Directorio permitido para resolver assets relativos durante la validación.
  --diagnostics-json Emite solo un diagnóstico técnico saneado por stderr (sin rutas ni contenido).
  -h, --help         Muestra esta ayuda.
  --version          Muestra la versión.

Comandos:
  parse              Convierte Markdown a IR JSON y valida el resultado.
  validate           Valida un Markdown o un documento IR JSON sin exportarlo.
  export             Valida y exporta el IR como JSON, paquete XMind o SVG.

Entrada "-" lee desde stdin. La salida se escribe en stdout salvo que se indique --output.

Códigos de salida:
  0  Operación correcta.
  1  Error de sintaxis, parsing o validación del documento.
  2  Uso incorrecto o error de lectura/escritura.
  3  Error interno inesperado.
`;

function parseArguments(args: string[]): Options {
  const command = args[0];
  if (command !== 'parse' && command !== 'validate' && command !== 'export') {
    throw new UsageError('Indica uno de los comandos: parse, validate o export.');
  }

  let input: string | undefined;
  let output: string | undefined;
  let mode: Options['mode'] = 'compatible';
  let inputFormat: InputFormat | undefined;
  let format: Options['format'] = 'json';
  let exportMode: Options['exportMode'] = 'strict';
  let assetRoot: string | undefined;

  for (let index = 1; index < args.length; index += 1) {
    const arg = args[index];
    const next = args[index + 1];
    if (arg === undefined) continue;
    if (arg === '--output' || arg === '-o') {
      if (!next || next.startsWith('--')) throw new UsageError(`Falta el valor de ${arg}.`);
      output = next;
      index += 1;
    } else if (arg === '--mode') {
      if (next !== 'compatible' && next !== 'strict') {
        throw new UsageError('--mode debe ser compatible o strict.');
      }
      mode = next;
      index += 1;
    } else if (arg === '--input-format') {
      if (next !== 'markdown' && next !== 'json') {
        throw new UsageError('--input-format debe ser markdown o json.');
      }
      inputFormat = next;
      index += 1;
    } else if (arg === '--format') {
      if (next !== 'json' && next !== 'xmind' && next !== 'svg') {
        throw new UsageError('--format debe ser json, xmind o svg.');
      }
      format = next;
      index += 1;
    } else if (arg === '--export-mode') {
      if (next !== 'strict' && next !== 'compatible') {
        throw new UsageError('--export-mode debe ser strict o compatible.');
      }
      exportMode = next;
      index += 1;
    } else if (arg === '--asset-root') {
      if (!next || next.startsWith('--')) throw new UsageError('Falta el valor de --asset-root.');
      assetRoot = next;
      index += 1;
    } else if (arg.startsWith('-') && arg !== '-') {
      throw new UsageError(`Opción desconocida: ${arg}`);
    } else if (input === undefined) {
      input = arg;
    } else {
      throw new UsageError(`Argumento inesperado: ${arg}`);
    }
  }

  if (!input) throw new UsageError('Falta el archivo de entrada.');
  if (command !== 'export' && format !== 'json') {
    throw new UsageError('--format xmind y svg solo se admiten con el comando export.');
  }
  if (command !== 'export' && exportMode !== 'strict') {
    throw new UsageError('--export-mode solo se admite con export.');
  }
  if (command === 'parse' && inputFormat === 'json') {
    throw new UsageError('El comando parse solo admite entrada Markdown.');
  }
  if (command === 'parse' && extname(input).toLowerCase() === '.json') {
    throw new UsageError('El comando parse requiere un archivo Markdown.');
  }
  if (command === 'validate' && output) {
    throw new UsageError('validate no genera archivos; elimina --output.');
  }

  return {
    command,
    input,
    mode,
    format,
    exportMode,
    ...(output === undefined ? {} : { output }),
    ...(inputFormat === undefined ? {} : { inputFormat }),
    ...(assetRoot === undefined ? {} : { assetRoot }),
  };
}

async function readInput(input: string): Promise<string> {
  if (input === '-') {
    const chunks: Buffer[] = [];
    for await (const chunk of process.stdin) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    return Buffer.concat(chunks).toString('utf8');
  }
  try {
    return await readFile(resolve(input), 'utf8');
  } catch (error) {
    throw new IoError(`No se pudo leer "${input}": ${errorMessage(error)}`);
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function detectInputFormat(input: string, requested?: InputFormat): InputFormat {
  if (requested) return requested;
  if (input === '-') {
    throw new UsageError('Con stdin debes indicar --input-format markdown o json.');
  }
  return extname(input).toLowerCase() === '.json' ? 'json' : 'markdown';
}

function parseJson(source: string): unknown {
  try {
    return JSON.parse(source) as unknown;
  } catch (error) {
    throw new InputError(`JSON no válido: ${errorMessage(error)}`);
  }
}

function reportDiagnostics(
  diagnostics: Array<{
    code: string;
    message: string;
    path?: string;
    line?: number;
    column?: number;
  }>,
): void {
  for (const diagnostic of diagnostics) {
    const location = diagnostic.path
      ? ` (${diagnostic.path})`
      : diagnostic.line === undefined
        ? ''
        : ` (línea ${diagnostic.line}${diagnostic.column === undefined ? '' : `, columna ${diagnostic.column}`})`;
    humanDiagnostic(`[${diagnostic.code}]${location} ${diagnostic.message}\n`);
  }
}

function failValidation(
  diagnostics: Array<{
    code: string;
    message: string;
    path?: string;
    line?: number;
    column?: number;
  }>,
): never {
  reportDiagnostics(diagnostics);
  throw new InputError('El documento no supera la validación.');
}

async function loadIr(options: Options): Promise<{
  ir: unknown;
  warnings: ReturnType<typeof parseMarkdownWithDiagnostics>['diagnostics'];
}> {
  stage('input.read');
  const source = await readInput(options.input);
  stage('input.parse');
  const inputFormat = detectInputFormat(options.input, options.inputFormat);
  if (inputFormat === 'json') return { ir: parseJson(source), warnings: [] };

  try {
    const parsed = parseMarkdownWithDiagnostics(source, {
      sourcePath: options.input === '-' ? 'stdin.md' : options.input.replace(/\\/g, '/'),
      mode: options.mode,
    });
    return { ir: parsed.ir, warnings: parsed.diagnostics };
  } catch (error) {
    if (error instanceof Error && 'code' in error) {
      const parserError = error as Error & { code: string; line?: number; column?: number };
      const location =
        parserError.line === undefined
          ? ''
          : ` (línea ${parserError.line}${parserError.column === undefined ? '' : `, columna ${parserError.column}`})`;
      humanDiagnostic(`[${parserError.code}]${location} ${parserError.message}\n`);
      throw new InputError('No se pudo interpretar el Markdown.');
    }
    throw error;
  }
}

async function writeOutput(content: string, output?: string): Promise<void> {
  if (!output || output === '-') {
    process.stdout.write(content);
    return;
  }
  try {
    await writeFile(resolve(output), content, 'utf8');
  } catch (error) {
    throw new IoError(`No se pudo escribir "${output}": ${errorMessage(error)}`);
  }
}

async function run(options: Options): Promise<void> {
  const { ir, warnings } = await loadIr(options);
  if (warnings.length) reportDiagnostics(warnings);

  stage('ir.validate');
  const validation = validateIrDocumentComplete(ir, {
    ...(options.assetRoot ? { assetRootDirectory: resolve(options.assetRoot) } : {}),
  });
  if (!validation.valid) failValidation(validation.diagnostics);

  if (options.command === 'validate') {
    process.stdout.write('Documento válido: estructura y semántica IR v1.0.0 correctas.\n');
    return;
  }

  if (options.command === 'export' && options.format !== 'json') {
    stage('output.prepare');
    const extension = options.format === 'xmind' ? '.xmind' : '.svg';
    const outputPath =
      options.output ??
      (options.input === '-'
        ? `map${extension}`
        : options.input.replace(/\.[^./\\]+$/, '') + extension);
    if (options.input !== '-' && resolve(options.input) === resolve(outputPath)) {
      throw new UsageError('La ruta de salida no puede sobrescribir el archivo de entrada.');
    }
    if (outputPath === '-') {
      throw new UsageError(
        `La salida ${options.format.toUpperCase()} requiere una ruta de archivo; no admite stdout.`,
      );
    }
    if (options.format === 'xmind') {
      stage('xmind.export');
      const result = await exportXMindFile(ir as IrDocument, {
        outputPath: resolve(outputPath),
        mode: options.exportMode,
      });
      reportDiagnostics(result.diagnostics);
      process.stdout.write(`Paquete XMind generado: ${result.outputPath}\n`);
    } else {
      stage('svg.export');
      const result = await exportSvgFile(ir as IrDocument, {
        outputPath: resolve(outputPath),
        mode: options.exportMode,
      });
      reportDiagnostics(result.diagnostics);
      process.stdout.write(`SVG generado: ${result.outputPath}\n`);
    }
    return;
  }

  stage('output.serialize');
  const json = serializeIrJson(ir as IrDocument);
  stage('output.prepare');
  if (options.output && options.input !== '-') {
    const inputPath = resolve(options.input);
    const outputPath = resolve(options.output);
    if (inputPath === outputPath) {
      throw new UsageError('La ruta de salida no puede sobrescribir el archivo de entrada.');
    }
  }
  stage('output.write');
  await writeOutput(json, options.output);

  if (options.command === 'parse') {
    humanDiagnostic(`Markdown convertido a IR JSON: ${options.output ?? 'stdout'}\n`);
  }
}

async function main(): Promise<void> {
  const supplied = process.argv.slice(2);
  diagnosticJson = supplied.includes('--diagnostics-json');
  const args = supplied.filter((arg) => arg !== '--diagnostics-json');
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    process.stdout.write(HELP);
    return;
  }
  if (args[0] === '--version') {
    process.stdout.write(`${applicationVersion}\n`);
    return;
  }

  try {
    stage('arguments');
    const options = parseArguments(args);
    await run(options);
    finishDiagnostic();
  } catch (error) {
    let diagnosticCode: string;
    if (error instanceof UsageError) {
      diagnosticCode = 'USAGE_ERROR';
      humanDiagnostic(`Error de uso: ${error.message}\nConsulta "xmind-md --help".\n`);
      process.exitCode = EXIT.usage;
    } else if (error instanceof XMindExportError) {
      diagnosticCode = 'XMIND_EXPORT_ERROR';
      reportDiagnostics(error.diagnostics);
      humanDiagnostic(`Error de exportación XMind: ${error.message}\n`);
      process.exitCode = EXIT.invalid;
    } else if (error instanceof SvgExportError) {
      diagnosticCode = 'SVG_EXPORT_ERROR';
      reportDiagnostics(error.diagnostics);
      humanDiagnostic(`Error de exportación SVG: ${error.message}\n`);
      process.exitCode = EXIT.invalid;
    } else if (error instanceof InputError) {
      diagnosticCode = 'INPUT_ERROR';
      if (error.message !== 'El documento no supera la validación.') {
        humanDiagnostic(`Error de entrada: ${error.message}\n`);
      }
      process.exitCode = EXIT.invalid;
    } else if (error instanceof IoError) {
      diagnosticCode = 'IO_ERROR';
      humanDiagnostic(`Error de E/S: ${error.message}\n`);
      process.exitCode = EXIT.usage;
    } else {
      diagnosticCode = 'INTERNAL_ERROR';
      humanDiagnostic(`Error interno: ${errorMessage(error)}\n`);
      process.exitCode = EXIT.internal;
    }
    finishDiagnostic(diagnosticCode);
  }
}

void main();
