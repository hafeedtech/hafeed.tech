// What a table says of a name. Read directly, a table also answers for what
// every object inherits: `toString` would pass for a known command.
export const entryOf = <A>(
  table: Readonly<Record<string, A>>,
  name: string,
): A | undefined => (Object.hasOwn(table, name) ? table[name] : undefined)
