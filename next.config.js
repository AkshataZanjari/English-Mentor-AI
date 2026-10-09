/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      {
        source: '/pos',
        destination: '/practice',
        permanent: true,
      },
      {
        source: '/practice',
        destination: '/practice/rewrite',
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
