export const BANK_ACCOUNTS = {
  USD: {
    currency: 'USD',
    currencySymbol: '$',
    label: 'USD ($) • Wire / ACH',
    accountHolder: 'PRECISE 3D METROLOGY & DESIGN SOLUTIONS UK LTD.',
    bankName: 'JP MORGAN CHASE BANK, N.A.',
    accountNumber: '20000013022075',
    wireRouting: '021000021',
    achRouting: '028000024',
    swiftBic: 'CHASUS33',
    bankAddress: '383 MADISON AVENUE, NEW YORK, NY 10179',
    pdfUrl: '/pdf/Bank-Details-02.pdf',
    pdfName: 'Bank-Details-02.pdf'
  },
  GBP: {
    currency: 'GBP',
    currencySymbol: '£',
    label: 'GBP (£) • UK / Europe',
    accountHolder: 'PRECISE 3D METROLOGY & DESIGN SOLUTIONS UK LTD.',
    bankName: 'World First UK Ltd',
    accountNumber: '25333907',
    sortCode: '23-68-24',
    iban: 'GB55WFST23682425333907',
    swiftBic: 'WFSTGB2L',
    bankAddress: 'Millbank Tower, 21-24 Millbank, London SW1P 4QP',
    pdfUrl: '/pdf/Bank-Details-01.pdf',
    pdfName: 'Bank-Details-01.pdf'
  }
};

export const downloadBankDetailsPdf = (url, name) => {
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', name);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
