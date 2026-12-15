export class StaticConfigLoader {}

export class HtmlValidate {
  validateString(_html: string, _filename?: string) {
    return Promise.resolve({ valid: true, results: [] });
  }
}
