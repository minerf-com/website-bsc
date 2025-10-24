const nextConfig = {
  async redirects() {
    return [
      // Old contract redirect
      {
        source: '/0x7adC9340565b3006aa996209745AF9BA2689C225',
        destination: '/v1/0x7adC9340565b3006aa996209745AF9BA2689C225',
        permanent: true,
      },
      {
        source: '/0x7adC9340565b3006aa996209745AF9BA2689C225/facility/:walletAddress',
        destination: '/v1/0x7adC9340565b3006aa996209745AF9BA2689C225/facility/:walletAddress',
        permanent: true,
      },
    ]
  },
}
 
export default nextConfig