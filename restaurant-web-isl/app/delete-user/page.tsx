import { getTenantConfig } from "@/lib/whitelabel";
import { BrandLogo } from "@/components/brand-logo";

export default function DeleteUserPage() {
  const tenant = getTenantConfig();

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-light p-4">
      <div className="w-full max-w-md p-8 bg-white border border-border-light rounded-xl shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <BrandLogo
            src={tenant.branding.logo.light}
            alt={`${tenant.branding.appName} logo`}
            size={44}
            priority
          />
          <h1 className="text-2xl font-bold">Account Deletion</h1>
        </div>
        
        <p className="text-text-secondary mb-6">
          If you would like to delete your account and all associated personal data from {tenant.branding.appName}, please follow the instructions below.
        </p>
        
        <div className="bg-primary/5 p-4 rounded-lg border border-primary/20 mb-6">
          <h2 className="font-semibold mb-2">How to request account deletion:</h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-text-secondary">
            <li>Send an email to <a href="mailto:support@dharfar.com" className="text-primary hover:underline font-medium">support@dharfar.com</a></li>
            <li>Use the subject line: <strong className="text-text-primary">Account Deletion Request</strong></li>
            <li>Include the phone number associated with your account in the email body.</li>
          </ol>
        </div>

        <p className="text-sm text-text-secondary mb-6 leading-relaxed">
          Once we receive your request, we will process the deletion of your account and securely remove all your personal data (including profile details, addresses, and order history) within 30 days.
        </p>
      </div>
    </div>
  );
}
