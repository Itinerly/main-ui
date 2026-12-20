/**
 * The day a click on the map's lines asks for, or null for none. `under` are the days of the lines
 * right under the cursor, topmost first, and `near` of those within reach: a line that is hit
 * exactly wins, and a near miss goes to a day that is not open yet.
 */
export function pickedDay(under: number[], near: number[], openDay: number): number | null {
  const picked = under[0] ?? near.find((day) => day !== openDay)
  return picked === undefined || picked === openDay ? null : picked
}
