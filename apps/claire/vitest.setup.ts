import 'dotenv/config'

// Enable the S3 URL plugin in tests without talking to R2. Find/populate still
// builds public object URLs, which is what relationship regression coverage needs.
process.env.S3_BUCKET ||= 'claire-website-media'
process.env.S3_ENDPOINT ||= 'https://example.r2.cloudflarestorage.com'
process.env.S3_ACCESS_KEY_ID ||= 'test'
process.env.S3_SECRET_ACCESS_KEY ||= 'test'
process.env.S3_PUBLIC_URL ||= 'https://media.clairefoody.com'
process.env.S3_REGION ||= 'auto'
