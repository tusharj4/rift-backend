import { ConfigService } from '@nestjs/config';

export const getRazorpayConfig = (configService: ConfigService) => ({
  keyId: configService.get('RAZORPAY_KEY_ID'),
  keySecret: configService.get('RAZORPAY_KEY_SECRET'),
  webhookSecret: configService.get('RAZORPAY_WEBHOOK_SECRET'),
  environment: configService.get('NODE_ENV') === 'production' ? 'production' : 'sandbox',
  currency: configService.get('RAZORPAY_CURRENCY', 'INR'),
  timeout: parseInt(configService.get('RAZORPAY_TIMEOUT', '300000')), // 5 minutes
  retryAttempts: parseInt(configService.get('RAZORPAY_RETRY_ATTEMPTS', '3')),
  retryDelay: parseInt(configService.get('RAZORPAY_RETRY_DELAY', '1000')), // 1 second
  platformFeePercentage: parseFloat(configService.get('PLATFORM_FEE_PERCENTAGE', '2.5')), // 2.5%
  taxPercentage: parseFloat(configService.get('TAX_PERCENTAGE', '18')), // 18% GST
  minPaymentAmount: parseInt(configService.get('MIN_PAYMENT_AMOUNT', '100')), // ₹1.00
  maxPaymentAmount: parseInt(configService.get('MAX_PAYMENT_AMOUNT', '10000000')), // ₹1,00,000
  supportedMethods: configService.get('SUPPORTED_PAYMENT_METHODS', 'card,upi,netbanking,wallet,emi').split(','),
  supportedCurrencies: configService.get('SUPPORTED_CURRENCIES', 'INR,USD').split(','),
  orderExpiryMinutes: parseInt(configService.get('ORDER_EXPIRY_MINUTES', '30')), // 30 minutes
  refundWindowDays: parseInt(configService.get('REFUND_WINDOW_DAYS', '7')), // 7 days
  enableCOD: configService.get('ENABLE_COD', 'false') === 'true',
  codMinAmount: parseInt(configService.get('COD_MIN_AMOUNT', '500')), // ₹5.00
  codMaxAmount: parseInt(configService.get('COD_MAX_AMOUNT', '2000')), // ₹20.00
  enableEMI: configService.get('ENABLE_EMI', 'true') === 'true',
  emiMinAmount: parseInt(configService.get('EMI_MIN_AMOUNT', '1000')), // ₹10.00
  enableUPI: configService.get('ENABLE_UPI', 'true') === 'true',
  enableWallet: configService.get('ENABLE_WALLET', 'true') === 'true',
  enableNetBanking: configService.get('ENABLE_NET_BANKING', 'true') === 'true',
  enableCards: configService.get('ENABLE_CARDS', 'true') === 'true',
  webhookEvents: [
    'payment.captured',
    'payment.failed',
    'order.paid',
    'refund.created',
    'refund.processed'
  ],
  testMode: configService.get('NODE_ENV') !== 'production',
  debugMode: configService.get('RAZORPAY_DEBUG', 'false') === 'true',
  logLevel: configService.get('RAZORPAY_LOG_LEVEL', 'info'),
  enableRetries: configService.get('RAZORPAY_ENABLE_RETRIES', 'true') === 'true',
  maxRetries: parseInt(configService.get('RAZORPAY_MAX_RETRIES', '3')),
  retryBackoffMs: parseInt(configService.get('RAZORPAY_RETRY_BACKOFF_MS', '1000')),
  enableMetrics: configService.get('RAZORPAY_ENABLE_METRICS', 'true') === 'true',
  metricsInterval: parseInt(configService.get('RAZORPAY_METRICS_INTERVAL', '60000')), // 1 minute
  enableAlerts: configService.get('RAZORPAY_ENABLE_ALERTS', 'true') === 'true',
  alertThresholds: {
    failureRate: parseFloat(configService.get('RAZORPAY_ALERT_FAILURE_RATE', '0.05')), // 5%
    responseTime: parseInt(configService.get('RAZORPAY_ALERT_RESPONSE_TIME', '5000')), // 5 seconds
    errorRate: parseFloat(configService.get('RAZORPAY_ALERT_ERROR_RATE', '0.01')) // 1%
  }
});
