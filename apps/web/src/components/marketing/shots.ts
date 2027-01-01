/**
 * Product screenshots used on the public site (public/site/).
 *
 * Every image is a capture of the real Sonalit web app running against invented
 * demonstration data: no customer, driver, registration or live position in any
 * of them is real. Re-capture them when the screens change.
 */
export interface Shot {
  /** Large desktop capture and its intrinsic size. */
  src: string;
  width: number;
  height: number;
  /** 960px-wide copy of the same capture. */
  small: string;
  /** Capture of the same screen at phone width. */
  mobile: { src: string; width: number; height: number };
  alt: string;
}

const shot = (
  name: string,
  [width, height]: [number, number],
  mobile: [string, number, number],
  alt: string,
): Shot => ({
  src: `/site/${name}-${width}.webp`,
  width,
  height,
  small: `/site/${name}-960.webp`,
  mobile: { src: `/site/${mobile[0]}.webp`, width: mobile[1], height: mobile[2] },
  alt,
});

export const SHOTS = {
  command: shot(
    'command',
    [1800, 1288],
    ['m-command-800', 800, 948],
    'Sonalit Command Centre with counts of vehicles reporting, active convoys, open incidents and open alerts.',
  ),
  liveMap: shot(
    'live-map',
    [1600, 784],
    ['m-live-map-800', 800, 892],
    'Live map of the fleet with tracked vehicles, counts of moving and stationary units and filters by status.',
  ),
  fleet: shot(
    'fleet',
    [1600, 699],
    ['m-fleet-800', 800, 980],
    'Vehicle register showing each vehicle, its driver, last report time and insurance and inspection dates.',
  ),
  convoys: shot(
    'convoys',
    [1600, 631],
    ['m-convoys-620', 620, 760],
    'Convoys with their route, progress and schedule.',
  ),
  containers: shot(
    'containers',
    [1600, 950],
    ['m-containers-800', 800, 1104],
    'Container Delivery System overview with registered containers, active movements, electronic locks and delayed trips.',
  ),
  alerts: shot(
    'alerts',
    [1600, 850],
    ['m-alerts-792', 792, 578],
    'Alert queue showing what happened, how severe it is and whether someone has acknowledged it.',
  ),
} satisfies Record<string, Shot>;
