import { gridSampler, randomStream, survey } from './ranges-survey.js';
onmessage = ({ data }) => { postMessage(null); const output = survey(data, randomStream, gridSampler), arrays = [...Object.values(output), ...output.crests.flatMap(Object.values)]; postMessage(output, arrays.filter(ArrayBuffer.isView).map(a => a.buffer)); };
