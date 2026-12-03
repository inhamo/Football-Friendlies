// Adds Google sign-in's native setup only once its iOS URL scheme is known.
// Set EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME in .env.local (see docs/LOGIN_SETUP.md).
module.exports = ({ config }) => {
  const scheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME;
  if (!scheme) return config;
  return {
    ...config,
    plugins: [
      ...(config.plugins || []),
      ["@react-native-google-signin/google-signin", { iosUrlScheme: scheme }],
    ],
  };
};
