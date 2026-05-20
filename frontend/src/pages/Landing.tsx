import { Link } from "react-router-dom";

import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Separator } from "../components/ui/separator";

const features = [
  {
    title: "Grounded answers",
    description: "Responses are grounded in your uploaded documents with citations you can verify.",
  },
  {
    title: "Fast ingestion",
    description: "Upload PDFs and text files; we chunk, embed, and index them for retrieval.",
  },
  {
    title: "Citation-first",
    description: "See snippets and page hints alongside each answer so you can trust the source.",
  },
  {
    title: "Private workspace",
    description: "Your documents stay scoped to your account. Sign in to manage your library.",
  },
] as const;

export function Landing(): JSX.Element {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="glass-panel sticky top-3 z-40 mx-3 mt-3 rounded-2xl border border-white/60 dark:border-white/20">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <span className="hero-gradient-text text-lg font-semibold tracking-tight">DocMind</span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link to="/login">Sign in</Link>
            </Button>
            <Button asChild>
              <Link to="/register">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-4">
            <div className="glass-panel-strong mx-auto max-w-4xl rounded-3xl p-8 text-center md:p-12">
              <h1 className="text-4xl font-bold tracking-tight md:text-6xl">
                <span className="hero-gradient-text">AI document intelligence</span>
              </h1>
              <p className="mt-4 text-lg text-muted-foreground">
                Chat with your files using grounded retrieval, citations, and a clean workspace built for teams.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Button size="lg" asChild>
                  <Link to="/register">Create an account</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link to="/login">I already have an account</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-center text-2xl font-semibold tracking-tight">Why DocMind</h2>
            <p className="mx-auto mt-2 max-w-2xl text-center text-muted-foreground">
              Everything you need to turn documents into a searchable knowledge base.
            </p>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {features.map((feature) => (
                <Card key={feature.title} className="animate-in fade-in-0 duration-300">
                  <CardHeader>
                    <CardTitle className="text-lg">{feature.title}</CardTitle>
                    <CardDescription>{feature.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Separator />
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground sm:flex-row">
          <p>DocMind — grounded answers from your documents.</p>
          <div className="flex gap-4">
            <Link to="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-foreground">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
