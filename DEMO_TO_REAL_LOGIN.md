# How to Switch from Demo Login to Real Login

Currently, the backend has a "Demo Mode" enabled specifically for authentication. This allows reviewers or testers to bypass Twilio/Firebase real SMS costs and instantly log in using a static OTP.

When you are ready to use real OTPs (e.g., Firebase Authentication or Twilio) for actual users, you just need to disable this interceptor in the backend.

### Step 1: Remove the Demo Bypass code

Open the file `src/modules/auth/auth.controller.ts` in the `restaurant-backend-isl` project.

Find the `verifyOtp` function. You will see a block of code commented as `DEMO LOGIN`:

```typescript
  verifyOtp = async (req: TenantRequest, res: Response) => {
    this.logAction(req, 'verifyOtp');

    // 👇 REMOVE THIS ENTIRE DEMO BLOCK 👇
    // ── DEMO LOGIN: accept fixed OTP for demo phone, return a valid JWT ──
    if (isDemoPhone(req.body.phone)) {
      const { phone, otp } = req.body;
      if (otp !== DEMO_OTP) {
        return res.status(400).json({ success: false, message: `Invalid OTP. Demo account uses OTP: ${DEMO_OTP}` });
      }
      const demoUserId = `demo-user-${phone.replace(/\D/g, '')}`;
      const payload = { sub: demoUserId, phone, role: 'CUSTOMER', tenantId: 'default' };
      const accessToken = jwt.sign(payload, envConfig.JWT_SECRET, { expiresIn: '24h' });
      const refreshToken = `demo-refresh-${demoUserId}-${Date.now()}`;
      return this.success(res, {
        accessToken,
        refreshToken,
        user: { id: demoUserId, phone, role: 'CUSTOMER', isVerified: true, name: 'Demo User', email: 'demo@restaulab.com', avatarUrl: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        isNewUser: false,
      }, 'Login successful');
    }
    // 👆 REMOVE THIS ENTIRE DEMO BLOCK 👆
    // ─────────────────────────────────────────────────────────────────────

    const data = verifyOtpSchema.parse(req.body);
    // ... rest of the real verify logic
```

Delete that entire `if (isDemoPhone(req.body.phone)) { ... }` block.

Do the exact same thing for the `sendOtp` function right above it:

```typescript
// 👇 REMOVE THIS ENTIRE DEMO BLOCK 👇
// ── DEMO LOGIN: allow fixed demo phone to pass without sending SMS ──
if (isDemoPhone(req.body.phone)) {
  return this.success(
    res,
    { sent: true, message: "OTP sent successfully", expiresIn: 300 },
    "OTP sent successfully",
  );
}
// 👆 REMOVE THIS ENTIRE DEMO BLOCK 👆
```

### Step 2: Implement Real SMS Provider (Twilio/Firebase)

Once the bypass is removed, the backend will route to `authService.sendOtp` and `authService.verifyOtp`.

Currently, `authService.sendOtp` generates a random 6-digit code and saves it to the database (`otpVerification` table).
You need to add the code to actually text the user inside `src/modules/auth/auth.service.ts`:

```typescript
  async sendOtp(phone: string, tenantId: string) {
    // ... generates random OTP ...

    // TODO: Add your Twilio or MSG91 or Firebase code here!
    // Example:
    // await twilioClient.messages.create({
    //   body: `Your Restaulab OTP is ${otp}`,
    //   from: process.env.TWILIO_PHONE,
    //   to: phone
    // });

    // ...
  }
```

### Step 3: Update Environment Variables

You can then cleanly remove these variables from your `.env` file as they are no longer needed:

```env
DEMO_MODE=false
DEMO_OTP=123456
```

That's it! Your backend will now require actual SMS verification to check against the real OTP stored in your PostgreSQL database.
