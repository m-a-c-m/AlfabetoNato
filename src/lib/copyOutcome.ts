export type CopyOutcome = "copied" | "failed";

export async function copyText(
  write: (text: string) => Promise<void>,
  text: string,
): Promise<CopyOutcome> {
  try {
    await write(text);
    return "copied";
  } catch {
    return "failed";
  }
}
