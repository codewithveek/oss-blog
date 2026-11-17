import type { Metadata } from "next";
import Link from "next/link";
import PageWrapper from "@/src/app/components/PageWrapper";
import { Container } from "@/src/components/site/container";
import { PageHeader } from "@/src/components/site/page-header";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPolicy() {
  return (
    <PageWrapper>
      <Container className="max-w-3xl py-12 lg:py-20">
        <PageHeader eyebrow="Legal" title="Privacy policy" />
        <div className="prose-article mt-10">
          <h2>Introduction</h2>
          <p>
            This Privacy Policy explains how we collect, use, and protect your personal information
            when you use our services.
          </p>

          <h2>Information we collect</h2>
          <p>We collect information that you provide directly to us, including:</p>
          <ul>
            <li>Name and contact information</li>
            <li>Account credentials</li>
            <li>Payment information</li>
            <li>Usage data and preferences</li>
          </ul>

          <h2>How we use your information</h2>
          <p>We use the collected information to:</p>
          <ul>
            <li>Provide and maintain our services</li>
            <li>Process your transactions</li>
            <li>Send you important updates and notifications</li>
            <li>Improve our services and user experience</li>
          </ul>

          <h2>Data security</h2>
          <p>
            We implement appropriate security measures to protect your personal information from
            unauthorized access, alteration, or disclosure.
          </p>

          <h2>Third-party services</h2>
          <p>
            We may use third-party services that collect, monitor, and analyze user data to improve
            our service quality.
          </p>

          <h2>Your rights</h2>
          <p>You have the right to:</p>
          <ul>
            <li>Access your personal data</li>
            <li>Request corrections to your data</li>
            <li>Request deletion of your data</li>
            <li>Opt-out of marketing communications</li>
          </ul>

          <h2>Updates to this policy</h2>
          <p>
            We may update this Privacy Policy from time to time. We will notify you of any changes by
            posting the new Privacy Policy on this page.
          </p>

          <h2>Contact us</h2>
          <p>
            If you have any questions about this Privacy Policy, please{" "}
            <Link href="/contact">contact us</Link>.
          </p>
        </div>
      </Container>
    </PageWrapper>
  );
}
