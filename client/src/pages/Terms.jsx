import PolicyPage from '../components/layout/PolicyPage';

export default function Terms() {
  return (
    <PolicyPage
      eyebrow="Legal"
      title="Terms of Service"
      subtitle="The ground rules for shopping with GLAMORE. Clear, fair and written in plain English."
      updated="December 2026"
      sections={[
        {
          heading: 'Agreement to these terms',
          paragraphs: [
            'Welcome to GLAMORE. These Terms of Service govern your use of our website and your purchase of products from us. By browsing, creating an account or placing an order, you agree to these terms.',
            'If you do not agree with any part of these terms, please do not use our website or services.',
          ],
        },
        {
          heading: 'Your account',
          list: [
            'You must provide accurate, current information when creating an account and keep your details up to date.',
            'You are responsible for keeping your password confidential and for all activity under your account.',
            'You must be at least 18 years old, or have permission from a parent or guardian, to make a purchase.',
            'We may suspend or disable accounts involved in fraud, abuse or repeated violations of these terms.',
          ],
        },
        {
          heading: 'Products & pricing',
          paragraphs: [
            'All prices are displayed in Nigerian Naira (₦) and include applicable taxes unless stated otherwise. Delivery fees are shown at checkout before you pay.',
            'We do our best to describe and display every product accurately. Colours may appear slightly differently depending on your screen. Product images are illustrative.',
            'We reserve the right to correct pricing errors, update product information or discontinue products at any time. If an error affects an order you have placed, we will contact you with the option to confirm the corrected price or cancel.',
          ],
        },
        {
          heading: 'Orders & payment',
          paragraphs: [
            'Placing an order creates a reservation of stock. Your order is only confirmed once payment has been successfully verified. Unpaid orders are automatically cancelled after 30 minutes and the held items are returned to stock.',
            'Payments are processed securely by Paystack. By submitting payment details you confirm you are authorised to use the chosen payment method. We never see or store your full card details.',
            'In the rare event that stock becomes unavailable after payment (for example due to a listing error), we will contact you promptly and offer a replacement or a full refund.',
          ],
        },
        {
          heading: 'Shipping & delivery',
          paragraphs: [
            'We deliver to all 36 states and the Federal Capital Territory in Nigeria. Estimated delivery timelines are provided on our Shipping & Returns page and are estimates, not guarantees.',
            'Risk in the products passes to you on delivery. Please check your delivery promptly and report any missing, damaged or incorrect items within 48 hours.',
          ],
        },
        {
          heading: 'Returns & refunds',
          paragraphs: [
            'We want you to love what you ordered. If something isn\u2019t right, you may request a return within 7 days of delivery, provided the item is unused, in its original packaging and in a resalable condition.',
            'For hygiene and safety reasons, some items cannot be returned: opened beauty and cosmetics products, worn press-on nails, pierced jewellery and gift cards, unless faulty.',
            'Approved refunds are processed to the original payment method within 5–10 business days after we receive and inspect the returned item. Full details are on our Shipping & Returns page.',
          ],
        },
        {
          heading: 'Product reviews & user content',
          paragraphs: [
            'When you submit a review or contact message, you confirm it is your own honest opinion and is not misleading, offensive or unlawful. Reviews are moderated before publication and we may decline or remove content that violates these standards.',
          ],
        },
        {
          heading: 'Intellectual property',
          paragraphs: [
            'All content on this website — including the GLAMORE name and logo, text, graphics, images and design — is owned by or licensed to GLAMORE and may not be copied, reproduced or used for commercial purposes without written permission.',
          ],
        },
        {
          heading: 'Limitation of liability',
          paragraphs: [
            'Our products are provided for personal use. To the fullest extent permitted by law, GLAMORE is not liable for indirect or consequential losses arising from your use of our website or products. Nothing in these terms limits any rights you have under Nigerian consumer protection law.',
          ],
        },
        {
          heading: 'Governing law & contact',
          paragraphs: [
            'These terms are governed by the laws of the Federal Republic of Nigeria. If you have any questions about these Terms of Service, please contact us through our contact page.',
          ],
        },
      ]}
    />
  );
}
