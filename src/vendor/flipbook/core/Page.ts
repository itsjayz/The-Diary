export class Page {
  constructor(
    readonly index: number,
    readonly source: string,
  ) {}

  get pageNumber(): number {
    return this.index + 1
  }
}
