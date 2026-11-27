/**
 * Reading what kind of device a visitor is using.
 *
 * Why this exists: to decide which devices the board should be designed for.
 * It is not for identifying anyone, and nothing here is linked to an opinion.
 *
 * A caveat worth knowing: the device *model* is only reported by some
 * browsers. Android Chrome generally sends it; iOS Safari never does (it
 * reports "iPhone" and nothing finer), and Firefox sends very little. So the
 * model column is often blank, and the os/device_class/screen_width columns
 * are what actually carry the design information.
 */

export type DeviceInfo = {
  deviceClass: 'mobile' | 'tablet' | 'desktop' | 'unknown';
  os: string | null;
  osVersion: string | null;
  model: string | null;
};

/** Maps the client-hint platform string onto a short OS name. */
function osFromPlatform(platform: string): { os: string | null; osVersion: string | null } {
  const p = platform.toLowerCase();

  // "Android 14" / "iOS 17.1" / "Windows 10" / "macOS 14.2"
  const match = platform.match(/^([A-Za-z ]+?)[\s/]+([\d._]+)$/);
  const name = match ? match[1].trim() : platform;
  const version = match ? match[2].replace(/_/g, '.') : null;

  if (p.includes('android')) return { os: 'Android', osVersion: version };
  if (p.includes('ios')) return { os: 'iOS', osVersion: version };
  if (p.includes('windows')) return { os: 'Windows', osVersion: version };
  if (p.includes('macos') || p.includes('mac os')) return { os: 'macOS', osVersion: version };
  if (p.includes('chrome os') || p.includes('cros')) return { os: 'ChromeOS', osVersion: version };
  if (p.includes('linux')) return { os: 'Linux', osVersion: version };

  return { os: name || null, osVersion: version };
}

/**
 * Reads the hints a browser sends with the request. No JavaScript, no
 * permission prompt, and nothing that identifies the person.
 *
 * Returns null for anything that is not a real visitor (bots, curl, uptime
 * checkers), so the caller can skip recording it.
 */
export function readDevice(headers: Headers): DeviceInfo | null {
  const ua = headers.get('user-agent') ?? '';
  const mobileHint = headers.get('sec-ch-ua-mobile');
  const platform = headers.get('sec-ch-ua-platform') ?? '';
  const model = headers.get('sec-ch-ua-model');

  if (ua === '') return null;

  // Bots and command-line clients: not useful for design, and counting them
  // would skew the very totals this exists to inform. Reported as null so the
  // caller skips the row entirely.
  if (/bot|crawler|spider|slurp|curl|wget|python-requests|headless|monitor/i.test(ua)) {
    return null;
  }

  // --- operating system -------------------------------------------------
  let os: string | null = null;
  let osVersion: string | null = null;

  if (platform) {
    ({ os, osVersion } = osFromPlatform(platform));
  }

  // Chrome sends sec-ch-ua-platform as a bare "Android" with no version, so
  // the version has to come from the user agent even when the hint is present.
  // Without this, os_version is blank for essentially every real visitor.
  if (!osVersion) {
    const android = ua.match(/Android[\s/]([\d.]+)/);
    const ios = ua.match(/OS (\d+[._]\d+)/);
    const win = ua.match(/Windows NT ([\d.]+)/);
    const mac = ua.match(/Mac OS X (\d+[._]\d+)/);

    if (android) osVersion = android[1];
    else if (ios) osVersion = ios[1].replace(/_/g, '.');
    else if (win) osVersion = win[1];
    else if (mac) osVersion = mac[1].replace(/_/g, '.');
  }

  // Fill in the OS name when no platform hint was sent at all.
  if (!os) {
    if (/Android/.test(ua)) os = 'Android';
    else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS';
    else if (/Windows NT/.test(ua)) os = 'Windows';
    else if (/CrOS/.test(ua)) os = 'ChromeOS';
    else if (/Mac OS X/.test(ua)) os = 'macOS';
    else if (/Linux/.test(ua)) os = 'Linux';
  }

  // --- device class -----------------------------------------------------
  let deviceClass: DeviceInfo['deviceClass'] = 'desktop';

  if (mobileHint === '?1') {
    deviceClass = 'mobile';
  } else if (mobileHint === '?0') {
    deviceClass = 'desktop';
  } else if (/iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) {
    deviceClass = 'tablet';
  } else if (/Mobi|iPhone|Android.*Mobile/.test(ua)) {
    deviceClass = 'mobile';
  } else if (os === 'Android' || os === 'iOS') {
    // An iPhone that reports no hint is still a phone.
    deviceClass = /iPad/.test(ua) ? 'tablet' : 'mobile';
  }

  // --- model ------------------------------------------------------------
  // Almost always blank on iOS: Safari does not implement this hint.
  const cleanedModel = model && model !== '""' ? model.replace(/"/g, '').trim() : null;

  return {
    deviceClass,
    os,
    osVersion,
    model: cleanedModel && cleanedModel !== '' ? cleanedModel.slice(0, 60) : null,
  };
}
