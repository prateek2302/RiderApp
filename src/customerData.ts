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
  profile: CustomerProfile;
  places: SavedPlaces;
  preferences: RidePreferences;
  selectedRide: string;
  pickup: string;
  destination: string;
};

export function createDefaultCustomerAppData(email = 'alex.morgan@email.com') {
  return {
    profile: {
      name: 'Alex Morgan',
      phone: '(555) 012-3456',
      email,
    },
    places: {
      Home: 'Koramangala, Bangalore',
      Work: 'Indiranagar, Bangalore',
      Favorite: '',
    },
    preferences: {
      quietRide: false,
      coolTemperature: false,
      extraLuggage: false,
    },
    selectedRide: 'comfort',
    pickup: 'Current location',
    destination: 'MG Road',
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

  const { profile, places, preferences, selectedRide, pickup, destination } =
    value;
  if (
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
    pickup: typeof pickup === 'string' ? pickup : 'Current location',
    destination,
  };
}
