import { DemoRoleProvider } from '@/context/DemoRoleContext';
import { LocationProvider } from '@/context/LocationContext';
import { ToastProvider } from '@/components';
import { AppRouter } from '@/routes';

export function App() {
  return (
    <DemoRoleProvider>
      <ToastProvider>
        <LocationProvider>
          <AppRouter />
        </LocationProvider>
      </ToastProvider>
    </DemoRoleProvider>
  );
}

export default App;
