import type { Metadata } from "next";
import PageWrapper from "@/src/app/components/PageWrapper";
import { Container } from "@/src/components/site/container";
import { PageHeader } from "@/src/components/site/page-header";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions, feedback or ideas for an article? Send us a message.",
};

export default function ContactPage() {
  return (
    <PageWrapper>
      <Container className="max-w-2xl py-12 lg:py-20">
        <PageHeader
          eyebrow="Contact"
          title="Get in touch"
          description="Questions, feedback or an idea for an article? Send a message and we'll reply by email."
        />
        <div className="mt-10">
          <ContactForm />
        </div>
      </Container>
    </PageWrapper>
  );
}
