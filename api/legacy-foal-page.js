import { serveFoalPage } from './foal-page.js';

export default function handler(req, res) {
  return serveFoalPage(req, res, req.query?.horse);
}
