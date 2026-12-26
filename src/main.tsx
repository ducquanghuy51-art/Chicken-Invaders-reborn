import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { WaveSummaryDialog } from './components/WaveSummaryDialog';
import './index.css';
import './ui.css';

const root = createRoot(document.getElementById('root')!);

// Development-only fixture for responsive visual review.
if (import.meta.env.DEV && new URLSearchParams(location.search).get('ui-review') === 'wave') {
  root.render(<>
    <App />
    <WaveSummaryDialog wave={13} score={12500} scrap={340} inventoryCount={8}
      onOpenHangar={() => {}} onContinue={() => {}} />
  </>);
} else {
  root.render(<App />);
}
