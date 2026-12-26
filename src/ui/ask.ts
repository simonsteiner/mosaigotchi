// How the lab reads a sensor that was asked to switch on.

/**
 * A sensor's answer to being asked. One that throws is a no: the button
 * that asked rests meanwhile, and has to come back whatever happened.
 */
export async function answer(ask: () => Promise<boolean>): Promise<boolean> {
  try {
    return await ask();
  } catch {
    return false;
  }
}
