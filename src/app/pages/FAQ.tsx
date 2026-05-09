import { HelpCircle } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../components/ui/accordion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';

export function FAQ() {
  const faqs = [
    {
      question: "What makes a job 'verified' on Hirely?",
      answer: "Verified jobs have been manually reviewed by our team to ensure the company is legitimate, the pay is realistic for students, and there are no suspicious requirements or red flags. We verify the company's registration, check for previous complaints, and ensure all job details are accurate."
    },
    {
      question: "How do I know if a job is right for my schedule?",
      answer: "Look for jobs with the 'Flexible' badge, which indicates the employer is willing to work around your class schedule. Also check the 'Time Commitment' field on each listing - we require employers to specify expected weekly hours so you can make an informed decision."
    },
    {
      question: "What should I do if I suspect a job listing is a scam?",
      answer: "If you encounter a suspicious listing, please report it immediately using the 'Report' button on the job detail page. Red flags include requests for payment, unrealistic pay rates, vague job descriptions, or requests for personal financial information during the application process."
    },
    {
      question: "How does the mentorship program work?",
      answer: "Browse our verified mentors in the Mentorship section, filter by expertise, and request a session. Mentors typically respond within 24-48 hours to schedule a virtual meeting. Sessions can cover resume reviews, interview prep, career advice, or general guidance."
    },
    {
      question: "Can employers see my application status?",
      answer: "Employers can only see applications you've submitted to their specific jobs. Your application tracker is private to you and helps you manage deadlines and follow-ups across all your applications."
    },
    {
      question: "What's the difference between 'Entry' and 'Beginner' level jobs?",
      answer: "Entry-level jobs require no prior professional experience but may expect some relevant coursework or skills. Beginner-level jobs are designed for complete newcomers and often include training. Both are great for students!"
    },
    {
      question: "Are all remote jobs available to students outside the US?",
      answer: "Most remote positions on Hirely are US-based and may require US work authorization. Check the job listing's location and requirements section for specific eligibility details."
    },
    {
      question: "How often are new jobs posted?",
      answer: "We add new verified jobs daily. Set up your filters and check back regularly, or enable notifications to get alerts when jobs matching your criteria are posted."
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="bg-primary text-primary-foreground py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <HelpCircle className="w-16 h-16 mx-auto mb-4" />
            <h1 className="text-4xl md:text-5xl mb-4">Frequently Asked Questions</h1>
            <p className="text-xl text-primary-foreground/80">
              Find answers to common questions about Hirely
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Content */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Common Questions</CardTitle>
              <CardDescription>
                Can't find what you're looking for? Contact our support team.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {faqs.map((faq, index) => (
                  <AccordionItem key={index} value={`item-${index}`}>
                    <AccordionTrigger className="text-left">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>

          {/* Work in Progress Notice */}
          <Card className="mt-8 border-border bg-secondary">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <HelpCircle className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold mb-2">Still Building</h3>
                  <p className="text-sm text-muted-foreground">
                    We're continuously adding new resources and improving our platform.
                    If you have suggestions or need help with something not covered here,
                    please reach out through our Contact page.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
