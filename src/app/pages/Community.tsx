import { useState } from 'react';
import { MessageSquare, Users, TrendingUp, ThumbsUp, MessageCircle, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';

interface Discussion {
  id: string;
  title: string;
  author: string;
  authorImage: string;
  category: string;
  content: string;
  replies: number;
  likes: number;
  postedDate: string;
  tags: string[];
}

const discussions: Discussion[] = [
  {
    id: '1',
    title: 'How do I balance part-time work with a full course load?',
    author: 'Sarah M.',
    authorImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop',
    category: 'Work-Life Balance',
    content: 'I just got offered a part-time remote position (15 hrs/week) but I\'m taking 5 classes this semester. Any tips on time management?',
    replies: 12,
    likes: 24,
    postedDate: '2026-04-04',
    tags: ['time-management', 'part-time', 'advice']
  },
  {
    id: '2',
    title: 'Red flags in job postings - what to watch out for',
    author: 'Alex Chen',
    authorImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop',
    category: 'Safety & Trust',
    content: 'After applying to many jobs, I\'ve learned to spot scams. Here are the biggest red flags I\'ve noticed...',
    replies: 28,
    likes: 67,
    postedDate: '2026-04-03',
    tags: ['safety', 'scams', 'tips']
  },
  {
    id: '3',
    title: 'Just landed my first remote internship! 🎉',
    author: 'Maya Patel',
    authorImage: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop',
    category: 'Success Stories',
    content: 'After 15 applications, I finally got an offer as a UI/UX intern! Here\'s what worked for me...',
    replies: 18,
    likes: 92,
    postedDate: '2026-04-02',
    tags: ['success', 'internship', 'design']
  },
  {
    id: '4',
    title: 'Best tools for tracking job applications?',
    author: 'Jordan Lee',
    authorImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop',
    category: 'Productivity',
    content: 'I\'ve been using spreadsheets but it\'s getting messy. What do you all use to track applications, deadlines, and follow-ups?',
    replies: 15,
    likes: 31,
    postedDate: '2026-04-01',
    tags: ['productivity', 'tools', 'organization']
  },
  {
    id: '5',
    title: 'Interview prep tips for students with no experience',
    author: 'Chris Wong',
    authorImage: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&h=400&fit=crop',
    category: 'Interview Tips',
    content: 'I have my first job interview next week and I\'m nervous because I don\'t have any professional experience. How should I prepare?',
    replies: 22,
    likes: 45,
    postedDate: '2026-03-31',
    tags: ['interviews', 'advice', 'beginner']
  }
];

export function Community() {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = [
    'All Topics',
    'Work-Life Balance',
    'Safety & Trust',
    'Success Stories',
    'Interview Tips',
    'Productivity'
  ];

  const getTimeAgo = (dateStr: string) => {
    const days = Math.floor((new Date().getTime() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    return `${days} days ago`;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="bg-primary text-primary-foreground py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <Users className="w-16 h-16 mx-auto mb-4" />
            <h1 className="text-4xl md:text-5xl mb-4">Student Community</h1>
            <p className="text-xl text-primary-foreground/80">
              Connect with fellow students, share experiences, and get support from your peers
            </p>
          </div>
        </div>
      </section>

      {/* Community Stats */}
      <section className="container mx-auto px-4 py-8">
        <div className="grid md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6 text-center">
              <Users className="w-8 h-8 text-primary mx-auto mb-2" />
              <div className="text-2xl font-bold text-foreground">2.5K</div>
              <div className="text-sm text-muted-foreground">Active Members</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <MessageSquare className="w-8 h-8 text-accent-foreground mx-auto mb-2" />
              <div className="text-2xl font-bold text-foreground">150+</div>
              <div className="text-sm text-muted-foreground">Discussions</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <TrendingUp className="w-8 h-8 text-primary mx-auto mb-2" />
              <div className="text-2xl font-bold text-foreground">500+</div>
              <div className="text-sm text-muted-foreground">Success Stories</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <ThumbsUp className="w-8 h-8 text-primary mx-auto mb-2" />
              <div className="text-2xl font-bold text-foreground">98%</div>
              <div className="text-sm text-muted-foreground">Satisfaction</div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Main Content */}
      <section className="container mx-auto px-4 pb-12">
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Categories</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {categories.map((category) => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category.toLowerCase())}
                    className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                      selectedCategory === category.toLowerCase()
                        ? 'bg-primary text-primary-foreground'
                        : 'hover:bg-muted'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-secondary to-accent border-border">
              <CardHeader>
                <CardTitle className="text-lg">Community Guidelines</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-foreground">
                <p>✓ Be respectful and supportive</p>
                <p>✓ Share honest experiences</p>
                <p>✓ Help others when you can</p>
                <p>✓ Report suspicious content</p>
                <p>✗ No self-promotion</p>
                <p>✗ No harassment</p>
              </CardContent>
            </Card>
          </div>

          {/* Discussions */}
          <div className="lg:col-span-3">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold">Recent Discussions</h2>
              <Button>
                <MessageCircle className="w-4 h-4 mr-2" />
                Start Discussion
              </Button>
            </div>

            <Tabs defaultValue="recent" className="space-y-6">
              <TabsList>
                <TabsTrigger value="recent">Recent</TabsTrigger>
                <TabsTrigger value="popular">Most Popular</TabsTrigger>
                <TabsTrigger value="unanswered">Needs Help</TabsTrigger>
              </TabsList>

              <TabsContent value="recent" className="space-y-4">
                {discussions.map((discussion) => (
                  <Card key={discussion.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-start gap-4">
                        <img
                          src={discussion.authorImage}
                          alt={discussion.author}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        <div className="flex-1">
                          <CardTitle className="text-lg mb-1">
                            {discussion.title}
                          </CardTitle>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground">
                            <span>{discussion.author}</span>
                            <span>•</span>
                            <Badge variant="outline">{discussion.category}</Badge>
                            <span>•</span>
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {getTimeAgo(discussion.postedDate)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-foreground">{discussion.content}</p>
                      <div className="flex flex-wrap gap-2">
                        {discussion.tags.map((tag, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                      <div className="flex items-center gap-6 text-sm text-muted-foreground pt-2 border-t">
                        <div className="flex items-center gap-2">
                          <MessageCircle className="w-4 h-4" />
                          <span>{discussion.replies} replies</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <ThumbsUp className="w-4 h-4" />
                          <span>{discussion.likes} likes</span>
                        </div>
                        <Button variant="ghost" size="sm" className="ml-auto">
                          Join Discussion
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="popular" className="space-y-4">
                {discussions
                  .sort((a, b) => b.likes - a.likes)
                  .map((discussion) => (
                    <Card key={discussion.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="flex items-start gap-4">
                          <img
                            src={discussion.authorImage}
                            alt={discussion.author}
                            className="w-12 h-12 rounded-full object-cover"
                          />
                          <div className="flex-1">
                            <CardTitle className="text-lg mb-1">
                              {discussion.title}
                            </CardTitle>
                            <div className="flex items-center gap-3 text-sm text-muted-foreground">
                              <span>{discussion.author}</span>
                              <span>•</span>
                              <Badge variant="outline">{discussion.category}</Badge>
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <p className="text-foreground">{discussion.content}</p>
                        <div className="flex items-center gap-6 text-sm text-muted-foreground pt-2 border-t">
                          <div className="flex items-center gap-2">
                            <MessageCircle className="w-4 h-4" />
                            <span>{discussion.replies} replies</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <ThumbsUp className="w-4 h-4" />
                            <span>{discussion.likes} likes</span>
                          </div>
                          <Button variant="ghost" size="sm" className="ml-auto">
                            Join Discussion
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </TabsContent>

              <TabsContent value="unanswered">
                <div className="text-center py-12">
                  <MessageCircle className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-xl font-semibold text-muted-foreground mb-2">All caught up!</h3>
                  <p className="text-muted-foreground">No unanswered questions at the moment.</p>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </section>

      {/* Community Benefits */}
      <section className="bg-card border-y py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Why Join Our Community?</h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="text-center">
              <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Peer Support</h3>
              <p className="text-muted-foreground">
                Get advice from students who understand exactly what you're going through
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center mx-auto mb-4">
                <MessageSquare className="w-8 h-8 text-accent-foreground" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Share Experiences</h3>
              <p className="text-muted-foreground">
                Learn from others' successes and mistakes to make better decisions
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-8 h-8 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Stay Motivated</h3>
              <p className="text-muted-foreground">
                Celebrate wins together and stay encouraged during the job search
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
