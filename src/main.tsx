import {createRoot} from 'react-dom/client';
import 'pretendard/dist/web/variable/pretendardvariable.css';
import './style.css';
import './mobile.css';
import './pwa.css';
import App from './App';
createRoot(document.getElementById('root')!).render(<App/>);
