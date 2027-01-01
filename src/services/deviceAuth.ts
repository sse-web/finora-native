import * as LocalAuthentication from 'expo-local-authentication';

export const hasDeviceLock = async () =>
  (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;

// set while the system prompt is open, so App Lock ignores the app going to the background for it
export let prompting = false;

/** True if the user proves it's them (biometrics or device PIN), or the phone has no screen lock at all */
export async function confirmDevice(promptMessage: string) {
  if (prompting) return false;
  prompting = true;
  try {
    if (!(await hasDeviceLock())) return true;
    return (await LocalAuthentication.authenticateAsync({ promptMessage })).success;
  } catch {
    return false;
  } finally {
    prompting = false;
  }
}
