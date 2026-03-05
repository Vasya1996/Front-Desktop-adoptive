import './buffer-polyfill';

import ReactDOM from 'react-dom/client';
import ReactGA from "react-ga4";

// Must be first: initialize Telegram mock environment before app modules.
import './mockEnv.ts';

import { Root } from '@/components/Root';
import './index.css';

ReactGA.initialize("G-F7VJLGRX7L");

ReactDOM.createRoot(document.getElementById('root')!).render(<Root/>);
