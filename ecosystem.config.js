module.exports = {
  apps: [
    {
      name: 'ether-arcana',
      script: 'bun',
      args: '--bun next start',
      cwd: process.cwd(),
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      error_file: './logs/pm2-error.log',
      out_file: './logs/pm2-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      max_memory_restart: '1G',
      // 等待应用启动的时间（毫秒）
      listen_timeout: 10000,
      // 应用重启前的等待时间
      kill_timeout: 5000,
    },
  ],
};

