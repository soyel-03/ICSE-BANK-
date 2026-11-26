export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.json({
    status: 'prototype',
    note: 'No persistent accounts or email delivery are configured.'
  });
}
