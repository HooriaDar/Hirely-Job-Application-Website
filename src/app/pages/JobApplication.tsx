import React from "react";
import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router";
import { ArrowLeft, Upload, CheckCircle } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { jobs } from "../data/jobs";
import { toast } from "sonner";

export function JobApplication() {
  const { id } = useParams();
  const navigate = useNavigate();
  const job = jobs.find((j) => j.id === id);
  const [submitted, setSubmitted] = useState(false);
  const [resumeError, setResumeError] = useState("");
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    coverLetter: "",
    additionalInfo: "",
    resume: null as File | null,
    linkedIn: "",
    portfolio: "",
  });
  const phonePattern = /^\+?[\d\s().-]+$/;

  if (!job) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h2 className="text-2xl font-semibold mb-4">Job not found</h2>
        <Button asChild>
          <Link to="/">Back to Jobs</Link>
        </Button>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!phonePattern.test(formData.phone.trim()) || !/\d/.test(formData.phone)) {
      toast.error("Phone number format is wrong", {
        description: "Use numbers only. A + is allowed for the country code.",
      });
      return;
    }

    if (!formData.resume) {
      setResumeError("Please upload your resume/CV before submitting.");
      toast.error("Please upload your resume/CV", {
        description: "Resume/CV is required before you submit your application.",
      });
      return;
    }

    // In a real app, this would submit to a backend
    toast.success("Application Sent Successfully!", {
      description: "You can track this in My Applications.",
    });
    setSubmitted(true);
    setTimeout(() => {
      navigate("/");
    }, 3000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, resume: e.target.files[0] });
      setResumeError("");
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <CheckCircle className="w-16 h-16 text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Application Submitted!</h2>
            <p className="text-muted-foreground mb-6">
              Your application for {job.title} at {job.company} has been
              successfully submitted.
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              Redirecting you to the homepage...
            </p>
            <Button asChild className="w-full">
              <Link to="/">Back to Jobs</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <Button variant="ghost" className="mb-6" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Apply for {job.title}</CardTitle>
            <CardDescription>
              {job.company} • {job.location}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Personal Information</h3>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name *</Label>
                    <Input
                      id="fullName"
                      required
                      value={formData.fullName}
                      onChange={(e) =>
                        setFormData({ ...formData, fullName: e.target.value })
                      }
                      placeholder="John Doe"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      placeholder="john@example.com"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    placeholder="+1 (555) 000-0000"
                    pattern="^\+?[\d\s().-]+$"
                    title="Use numbers only. A + is allowed for the country code."
                  />
                </div>
              </div>

              {/* Resume Upload */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Resume & Documents</h3>

                <div className="space-y-2">
                  <Label htmlFor="resume">Resume/CV *</Label>
                  <div
                    className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                      resumeError
                        ? "border-destructive bg-destructive/10"
                        : "border-border hover:border-primary"
                    }`}
                  >
                    <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                    <Label htmlFor="resume" className="cursor-pointer">
                      <span className="text-primary hover:text-primary/80">
                        Upload a file
                      </span>
                      <span className="text-muted-foreground"> or drag and drop</span>
                    </Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      PDF, DOC, DOCX up to 10MB
                    </p>
                    <Input
                      id="resume"
                      type="file"
                      onChange={handleFileChange}
                      className="hidden"
                      accept=".pdf,.doc,.docx"
                    />
                    {formData.resume && (
                      <p className="mt-2 text-sm text-primary">
                        Selected: {formData.resume.name}
                      </p>
                    )}
                  </div>
                  {resumeError && (
                    <p className="rounded-md border border-destructive bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
                      {resumeError}
                    </p>
                  )}
                </div>
              </div>

              {/* Additional Information */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">
                  Additional Information
                </h3>

                <div className="space-y-2">
                  <Label htmlFor="additionalInfo">
                    Why are you interested in this position? *
                  </Label>
                  <Textarea
                    id="additionalInfo"
                    required
                    value={formData.additionalInfo}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        additionalInfo: e.target.value,
                      })
                    }
                    placeholder="Tell us why you're interested and what makes you a great fit..."
                    rows={4}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="coverLetter">Cover Letter (Optional)</Label>
                  <Textarea
                    id="coverLetter"
                    value={formData.coverLetter}
                    onChange={(e) =>
                      setFormData({ ...formData, coverLetter: e.target.value })
                    }
                    placeholder="Optional: Attach a formal cover letter if you'd like..."
                    rows={6}
                  />
                  <p className="text-sm text-muted-foreground">
                    Since you've filled out the section above, a cover letter is
                    optional.
                  </p>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="linkedIn">LinkedIn Profile</Label>
                    <Input
                      id="linkedIn"
                      value={formData.linkedIn}
                      onChange={(e) =>
                        setFormData({ ...formData, linkedIn: e.target.value })
                      }
                      placeholder="https://linkedin.com/in/johndoe"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="portfolio">Portfolio/Website</Label>
                    <Input
                      id="portfolio"
                      value={formData.portfolio}
                      onChange={(e) =>
                        setFormData({ ...formData, portfolio: e.target.value })
                      }
                      placeholder="https://johndoe.com"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button type="submit" className="flex-1" size="lg">
                  Submit Application
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(-1)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
