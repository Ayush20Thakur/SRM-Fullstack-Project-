require('dotenv').config();

const cors = require('cors');
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');

const { appConfig, getConfigWarnings } = require('./config');
const bfhlRouter = require('./routes/bfhl');

const app = express();

const corsOptions = {
  origin(origin, callback) {
    if (appConfig.corsAllowedOrigins === '*') {
      callback(null, true);
      return;
    }

    if (!origin || appConfig.corsAllowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error('Origin not allowed by CORS.'));
  }
};

app.disable('x-powered-by');
app.use(helmet());
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '50kb' }));
app.use(morgan('dev'));

app.get('/', (_request, response) => {
  response.json({
    message: 'SRM BFHL API is running.',
    endpoint: '/bfhl',
    method: 'POST'
  });
});

app.get('/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.use('/bfhl', bfhlRouter);

app.use((error, _request, response, _next) => {
  if (error && error.message === 'Origin not allowed by CORS.') {
    return response.status(403).json({
      error: 'This origin is not allowed to access the API.'
    });
  }

  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return response.status(400).json({
      error: 'Invalid JSON payload. Send a valid JSON body with a "data" array.'
    });
  }

  console.error(error);
  return response.status(500).json({
    error: 'Internal server error'
  });
});

if (require.main === module) {
  const warnings = getConfigWarnings();

  warnings.forEach((warning) => {
    console.warn(`[config] ${warning}`);
  });

  app.listen(appConfig.port, () => {
    console.log(`BFHL API listening on port ${appConfig.port}`);
  });
}

module.exports = app;
