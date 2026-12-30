export type CustomerProfile = {
  name: string;
  phone: string;
  email: string;
};

export type SavedPlaces = {
  Home: string;
  Work: string;
  Favorite: string;
};

export type RidePreferences = {
  quietRide: boolean;
  coolTemperature: boolean;
  extraLuggage: boolean;
};

export type CustomerAppData = {
  walletBalance: number;
  profile: CustomerProfile;
  places: SavedPlaces;
  preferences: RidePreferences;
  selectedRide: string;
  destination: string;
};

export function createDefaultCustomerAppData(email = 'alex.morgan@email.com') {
  return {
    walletBalance: 42.8,
    profile: {
      name: 'Alex Morgan',
      phone: '(555) 012-3456',
      email,
    },
    places: {
      Home: 'Brooklyn, NY',
      Work: 'Manhattan, NY',
      Favorite: '',
    },
    preferences: {
      quietRide: false,
      coolTemperature: false,
      extraLuggage: false,
    },
    selectedRide: 'comfort',
    destination: 'The High Line',
  } satisfies CustomerAppData;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isStringRecord(
  value: unknown,
  keys: readonly string[],
): value is Record<string, string> {
  return isRecord(value) && keys.every(key => typeof value[key] === 'string');
}

function isBooleanRecord(
  value: unknown,
  keys: readonly string[],
): value is Record<string, boolean> {
  return isRecord(value) && keys.every(key => typeof value[key] === 'boolean');
}

export function parseCustomerAppData(payload: string): CustomerAppData {
  const value: unknown = JSON.parse(payload);
  if (!isRecord(value)) {
    throw new Error('Stored customer data has an unsupported format.');
  }

  const { walletBalance, profile, places, preferences, selectedRide, destination } =
    value;
  if (
    typeof walletBalance !== 'number' ||
    !Number.isFinite(walletBalance) ||
    !isStringRecord(profile, ['name', 'phone', 'email']) ||
    !isStringRecord(places, ['Home', 'Work', 'Favorite']) ||
    !isBooleanRecord(preferences, [
      'quietRide',
      'coolTemperature',
      'extraLuggage',
    ]) ||
    (selectedRide !== 'bike' &&
      selectedRide !== 'comfort' &&
      selectedRide !== 'xl') ||
    typeof destination !== 'string'
  ) {
    throw new Error('Stored customer data has an unsupported format.');
  }

  return {
    walletBalance,
    profile: {
      name: profile.name,
      phone: profile.phone,
      email: profile.email,
    },
    places: {
      Home: places.Home,
      Work: places.Work,
      Favorite: places.Favorite,
    },
    preferences: {
      quietRide: preferences.quietRide,
      coolTemperature: preferences.coolTemperature,
      extraLuggage: preferences.extraLuggage,
    },
    selectedRide,
    destination,
  };
}
