import { useNavigate } from 'react-router-dom'
import { Button, Icon, StateBlock } from '../../components/ui'
import { OnboardingShell } from '../../components/layout/OnboardingShell'

export function WelcomeScreen() {
  const navigate = useNavigate()

  return (
    <OnboardingShell
      title="Set up SMARTBIZ"
      description="A few short steps will make your sales, stock and profit easier to track."
      step={{ current: 1, total: 5, label: 'Welcome' }}
    >
      <div className="space-y-5">
        <StateBlock
          variant="success"
          title="Let's set up your workspace"
          description="Your details, currency, and first product will be saved to your business account."
        />
        <div className="grid gap-3 sm:grid-cols-3">
          {['Track every sale', 'Know your stock', 'See real profit'].map((item) => (
            <div key={item} className="rounded-lg border border-line bg-ivory/60 p-3 text-sm font-semibold text-deep-navy">
              {item}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 border-t border-line pt-4">
          <Button onClick={() => navigate('/onboarding/business')}>
            Start setup
            <Icon name="arrowRight" size={16} />
          </Button>
          <Button variant="secondary" onClick={() => navigate('/login')}>
            Sign in instead
          </Button>
        </div>
      </div>
    </OnboardingShell>
  )
}