import PolicyPage from '../components/layout/PolicyPage';

export default function ShippingReturns() {
  return (
    <PolicyPage
      eyebrow="Customer Care"
      title="Shipping & Returns"
      subtitle="Everything you need to know about how your GLAMORE order travels to you — and what to do if it isn&rsquo;t quite right."
      updated="December 2026"
      sections={[
        {
          heading: 'Delivery options & timelines',
          paragraphs: [
            'We deliver nationwide across all 36 states and the Federal Capital Territory. Once your order is confirmed, our team prepares and dispatches it with care.',
          ],
          list: [
            'Lagos & Abuja: 1–2 business days after payment confirmation.',
            'Other major cities (Port Harcourt, Ibadan, Kano, Enugu): 2–4 business days.',
            'All other locations: 3–6 business days.',
            'You will receive updates in real time on your order page as your order moves from processing to shipped to delivered.',
          ],
        },
        {
          heading: 'Shipping fees',
          paragraphs: [
            'We charge one flat shipping fee per order, shown clearly at checkout before you pay. Many orders qualify for complimentary shipping — when your order subtotal reaches our free-shipping threshold, shipping is on us. The current threshold is displayed on our homepage and in your shopping bag.',
            'If your order qualifies, the shipping fee is automatically removed at checkout.',
          ],
        },
        {
          heading: 'How to track your order',
          paragraphs: [
            'Every paid order has a unique order number (for example GLM-261221-A1B2C3). You can check its progress any time:',
          ],
          list: [
            'Signed in? Open My Account → My Orders and select your order to see its full timeline and any tracking details.',
            'Checking out as a guest? Use our Track Order page with your order number and the email you used at checkout.',
            'When your order ships, the courier name and tracking number appear on your order page.',
          ],
        },
        {
          heading: 'Returns & exchanges',
          paragraphs: [
            'If something isn\u2019t right, you may request a return within 7 days of delivery. Items must be unused, in their original packaging and in a resalable condition, with all tags attached.',
            'For hygiene and safety reasons, the following cannot be returned unless faulty: opened beauty and cosmetics products, worn press-on nails, pierced jewellery, and gift cards.',
          ],
          list: [
            'Contact us with your order number and the reason for the return.',
            'Our team will confirm eligibility and share return instructions.',
            'Once we receive and inspect the item, we\u2019ll send you a replacement or process your refund.',
          ],
        },
        {
          heading: 'Refunds',
          paragraphs: [
            'Approved refunds are issued to your original payment method. Most banks credit refunds within 5–10 business days after we process them. If your order was cancelled before payment, no charge was made and nothing needs to be refunded.',
            'If you paid for an order that was later cancelled (for example because the payment arrived after the order expired), our team will contact you to arrange a refund or a replacement.',
          ],
        },
        {
          heading: 'Damaged, missing or incorrect items',
          paragraphs: [
            'We pack every order carefully, but mistakes can happen. Please check your delivery as soon as it arrives and contact us within 48 hours if anything is damaged, missing or incorrect. Include your order number and clear photos where possible, and we&rsquo;ll make it right as quickly as we can.',
          ],
        },
        {
          heading: 'Unpaid & cancelled orders',
          paragraphs: [
            'Items are reserved for 30 minutes after you place an order. If payment isn\u2019t completed in that window, the order is automatically cancelled and the items are returned to stock. You can also cancel any unpaid order yourself from your account.',
            'Once an order is paid and processing, it can no longer be cancelled online — but our returns process is here to help.',
          ],
        },
      ]}
    />
  );
}
