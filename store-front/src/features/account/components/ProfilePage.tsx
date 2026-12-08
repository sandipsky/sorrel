import { useCustomer } from '@/features/auth';
import { usePageTitle } from '@/features/content';
import { Preferences } from './Preferences';
import { PrivacyActions } from './PrivacyActions';
import { ChangeEmailForm, ChangePasswordForm, ProfileForm } from './ProfileForms';

/** /account/profile: details and sizes, email, password, email preferences, and leaving. */
export const ProfilePage = () => {
  usePageTitle('Profile');
  const { customer } = useCustomer();
  if (!customer) return null;

  return (
    <section aria-labelledby="profile-title">
      <div className="account-section-head">
        <h2 className="h2" id="profile-title">
          Profile &amp; password
        </h2>
      </div>
      <div className="stack stack-6">
        <ProfileForm customer={customer} />
        <ChangeEmailForm customer={customer} />
        <ChangePasswordForm />
        <Preferences customer={customer} />
        <PrivacyActions />
      </div>
    </section>
  );
};
