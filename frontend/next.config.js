/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      buffer: require.resolve('buffer/'),
      fs: false,
      net: false,
      tls: false,
    };
    // sodium-native and require-addon are Node.js native modules — exclude from browser bundle
    config.externals = [
      ...(Array.isArray(config.externals) ? config.externals : []),
      'sodium-native',
      'require-addon',
    ];
    return config;
  },
};
module.exports = nextConfig;
