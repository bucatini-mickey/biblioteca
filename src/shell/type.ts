/** type.ts - the books' typefaces (src/type, all under the Open Font License), served with the app: nothing is fetched from elsewhere. */
import inter from '../type/inter.woff2';
import shippori from '../type/shippori-mincho.woff2';
import fraunces from '../type/fraunces.woff2';
import fell from '../type/im-fell.woff2';
import crimson from '../type/crimson.woff2';
import crimsonItalic from '../type/crimson-italic.woff2';
import bodoni from '../type/bodoni.woff2';
import bodoniItalic from '../type/bodoni-italic.woff2';
import newsreader from '../type/newsreader.woff2';
import schibsted from '../type/schibsted.woff2';

const FACES: [string, string, string, string?][] = [
	['Inter', inter, '100 900'], ['Shippori Mincho', shippori, '600'], ['Fraunces', fraunces, '100 900'], ['IM Fell DW Pica', fell, '400'],
	['Crimson Pro', crimson, '200 900'], ['Crimson Pro', crimsonItalic, '200 900', 'italic'], ['Bodoni Moda', bodoni, '400 900'], ['Bodoni Moda', bodoniItalic, '400 900', 'italic'],
	['Newsreader', newsreader, '200 800'], ['Schibsted Grotesk', schibsted, '400 900']
];
export const TYPE = FACES.map(([name, url, weight, style]) => `@font-face{font-family:'${name}';src:url('${url}') format('woff2');font-weight:${weight};font-style:${style ?? 'normal'};font-display:swap}`).join('');
