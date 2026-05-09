import { useState } from 'react';
import { Users, MessageCircle, ShieldCheck, Calendar, Search } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { mentors } from '../data/jobs';

export function Mentorship() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExpertise, setSelectedExpertise] = useState('All');
  const [requestedMentors, setRequestedMentors] = useState<Set<string>>(new Set());

  const handleRequestSession = (mentorId: string) => {
    setRequestedMentors(prev => new Set(prev).add(mentorId));
  };

  const allExpertise = ['All', ...Array.from(new Set(mentors.flatMap(m => m.expertise)))];

  const filteredMentors = mentors.filter(mentor => {
    const matchesSearch = 
      mentor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      mentor.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      mentor.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      mentor.expertise.some(e => e.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesExpertise = selectedExpertise === 'All' || mentor.expertise.includes(selectedExpertise);

    return matchesSearch && matchesExpertise;
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="bg-primary text-primary-foreground py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <Users className="w-16 h-16 mx-auto mb-4" />
            <h1 className="text-4xl md:text-5xl mb-4">Find Your Mentor</h1>
            <p className="text-xl text-primary-foreground/80">
              Connect with industry professionals who can guide your career journey
            </p>
          </div>
        </div>
      </section>

      {/* Why Mentorship Section */}
      <section className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card>
            <CardContent className="pt-6 text-center">
              <MessageCircle className="w-12 h-12 text-primary mx-auto mb-3" />
              <h3 className="font-semibold text-lg mb-2">Get Guidance</h3>
              <p className="text-sm text-muted-foreground">
                Receive personalized advice from professionals who've been where you are
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <ShieldCheck className="w-12 h-12 text-primary mx-auto mb-3" />
              <h3 className="font-semibold text-lg mb-2">Verified Mentors</h3>
              <p className="text-sm text-muted-foreground">
                All mentors are verified professionals with real industry experience
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <Calendar className="w-12 h-12 text-accent-foreground mx-auto mb-3" />
              <h3 className="font-semibold text-lg mb-2">Flexible Schedule</h3>
              <p className="text-sm text-muted-foreground">
                Book sessions that work around your class schedule
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filter */}
        <div className="mb-8">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search mentors by name, expertise, or company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedExpertise} onValueChange={setSelectedExpertise}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {allExpertise.map(expertise => (
                  <SelectItem key={expertise} value={expertise}>
                    {expertise}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Mentors Grid */}
        <Tabs defaultValue="all" className="space-y-6">
          <TabsList>
            <TabsTrigger value="all">All Mentors</TabsTrigger>
            <TabsTrigger value="available">Available Now</TabsTrigger>
            <TabsTrigger value="popular">Most Popular</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMentors.map(mentor => (
              <Card key={mentor.id} className="hover:shadow-lg transition-shadow flex flex-col">
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <img 
                      src={mentor.image} 
                      alt={mentor.name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <CardTitle className="text-lg">{mentor.name}</CardTitle>
                        {mentor.verified && (
                          <ShieldCheck className="w-4 h-4 text-primary" title="Verified Mentor" />
                        )}
                      </div>
                      <CardDescription className="text-sm">
                        {mentor.title} at {mentor.company}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 flex-1 flex flex-col">
                  <div className="flex flex-wrap gap-2">
                    {mentor.expertise.map((exp, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs">
                        {exp}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground flex-1">{mentor.bio}</p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    <span>Available: {mentor.availability}</span>
                  </div>
                  <Button
                    className="w-full mt-auto"
                    onClick={() => handleRequestSession(mentor.id)}
                    disabled={requestedMentors.has(mentor.id)}
                  >
                    {requestedMentors.has(mentor.id) ? (
                      'Request Sent'
                    ) : (
                      <>
                        <MessageCircle className="w-4 h-4 mr-2" />
                        Request Session
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="available" className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="col-span-full text-center py-12">
              <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Check back soon for mentors with immediate availability!</p>
            </div>
          </TabsContent>

          <TabsContent value="popular" className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMentors.slice(0, 3).map(mentor => (
              <Card key={mentor.id} className="hover:shadow-lg transition-shadow border-2 border-primary/20 flex flex-col">
                <CardHeader>
                  <Badge className="w-fit mb-2 bg-primary text-primary-foreground">Popular</Badge>
                  <div className="flex items-start gap-4">
                    <img 
                      src={mentor.image} 
                      alt={mentor.name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <CardTitle className="text-lg">{mentor.name}</CardTitle>
                        {mentor.verified && (
                          <ShieldCheck className="w-4 h-4 text-primary" title="Verified Mentor" />
                        )}
                      </div>
                      <CardDescription className="text-sm">
                        {mentor.title} at {mentor.company}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 flex-1 flex flex-col">
                  <div className="flex flex-wrap gap-2">
                    {mentor.expertise.map((exp, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs">
                        {exp}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground flex-1">{mentor.bio}</p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    <span>Available: {mentor.availability}</span>
                  </div>
                  <Button
                    className="w-full mt-auto"
                    onClick={() => handleRequestSession(mentor.id)}
                    disabled={requestedMentors.has(mentor.id)}
                  >
                    {requestedMentors.has(mentor.id) ? (
                      'Request Sent'
                    ) : (
                      <>
                        <MessageCircle className="w-4 h-4 mr-2" />
                        Request Session
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        </Tabs>
      </section>

      {/* Success Stories */}
      <section className="bg-card border-y py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Student Success Stories</h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-4">
                  <img 
                    src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop" 
                    alt="Student"
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div>
                    <div className="font-semibold">Jessica M.</div>
                    <div className="text-sm text-muted-foreground">CS Student</div>
                  </div>
                </div>
                <p className="text-sm text-foreground">
                  "My mentor helped me land my first internship! The resume review and mock interviews 
                  were invaluable. I couldn't have done it without their guidance."
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-4">
                  <img 
                    src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&h=400&fit=crop" 
                    alt="Student"
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div>
                    <div className="font-semibold">David L.</div>
                    <div className="text-sm text-muted-foreground">Design Student</div>
                  </div>
                </div>
                <p className="text-sm text-foreground">
                  "The portfolio feedback I received was game-changing. My mentor showed me how to 
                  present my work professionally, and I got 3 interview requests within a week!"
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-4">
                  <img 
                    src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&h=400&fit=crop" 
                    alt="Student"
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div>
                    <div className="font-semibold">Aisha K.</div>
                    <div className="text-sm text-muted-foreground">Marketing Student</div>
                  </div>
                </div>
                <p className="text-sm text-foreground">
                  "Having someone in the industry answer my questions and review my applications made 
                  all the difference. I feel so much more confident now!"
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
