const isProd = process.env.NODE_ENV === 'production';

function format(...args: unknown[]) {
  try {
    return args.map(a => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
  } catch {
    return args.join(' ');
  }
}

export const logger = {
  debug: (...args: unknown[]) => {
    if (!isProd) console.debug(format(...args));
  },
  info: (...args: unknown[]) => {
    if (!isProd) console.info(format(...args));
  },
  warn: (...args: unknown[]) => {
    console.warn(format(...args));
  },
  error: (...args: unknown[]) => {
    console.error(format(...args));
  }
};

