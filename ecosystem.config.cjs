/**
 * PM2 bilan bir nechta CPU yadrolarida API ni ishga tushirish (yuqori yuklama).
 * npm i -g pm2 && pm2 start ecosystem.config.cjs
 */
module.exports = {
  apps: [
    {
      name: "prmak-api",
      script: "server/index.js",
      instances: process.env.PM2_INSTANCES || "max",
      exec_mode: "cluster",
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production"
      }
    }
  ]
};
