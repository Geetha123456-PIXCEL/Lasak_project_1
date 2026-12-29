import { useState } from "react"
import { BookOpen, LayoutDashboard, Lock, Sparkles } from "lucide-react"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { ConfirmationDialog, Dialog } from "@/components/ui/dialog"
import { Dropdown } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { ProgressBar, ProgressRing } from "@/components/ui/progress"
import { RadioGroup } from "@/components/ui/radio-group"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState, ErrorState } from "@/components/ui/state-views"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/toast"
import { Tooltip } from "@/components/ui/tooltip"
import { AppLayout } from "@/layouts/AppLayout"
import { ContentSection, PageContainer } from "@/layouts/PageContainer"
import type { NavItem } from "@/layouts/Sidebar"

const sampleNav: NavItem[] = [
  { label: "Setup Check", to: "/", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Design System", to: "/dev/design-system", icon: <Sparkles className="h-4 w-4" />, badge: "DEV" },
  { label: "Module 01", to: "#", icon: <BookOpen className="h-4 w-4" />, locked: true },
  { label: "Module 02", to: "#", icon: <Lock className="h-4 w-4" />, locked: true },
]

export function DesignSystemShowcasePage() {
  const { toast } = useToast()
  const [checked, setChecked] = useState(true)
  const [radio, setRadio] = useState("search")
  const [tab, setTab] = useState("learn")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <AppLayout
      navItems={sampleNav}
      breadcrumbs={[{ label: "Home", to: "/" }, { label: "Dev", to: "/dev/design-system" }, { label: "Design System" }]}
      headerActions={
        <Dropdown
          trigger={<Button variant="outline" size="sm">Actions</Button>}
          items={[
            { label: "Trigger Success Toast", onSelect: () => toast({ title: "Saved", description: "Draft saved successfully.", variant: "success" }) },
            { label: "Open Modal", onSelect: () => setDialogOpen(true) },
            { label: "Reset Draft", destructive: true, onSelect: () => setConfirmOpen(true) },
          ]}
        />
      }
      sidebarFooter={<p className="text-xs text-slate-500">Dev Showcase Only</p>}
    >
      <PageContainer
        title="Platform Design System"
        description="Development-only showcase of all reusable components, states, and responsive layout primitives."
        actions={
          <Button
            size="sm"
            onClick={() => toast({ title: "Toast Notification", description: "Design system toast active.", variant: "success" })}
          >
            Test Toast
          </Button>
        }
      >
        <ContentSection title="1. Buttons & Badges">
          <Card>
            <CardContent className="flex flex-wrap items-center gap-3 pt-6">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button isLoading>Loading</Button>
              <Button disabled>Disabled</Button>
              <Badge>Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="success">Mastered</Badge>
              <Badge variant="warning">In Progress</Badge>
              <Badge variant="error">Locked</Badge>
              <Badge variant="outline">Outline</Badge>
            </CardContent>
          </Card>
        </ContentSection>

        <ContentSection title="2. Form Controls">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Inputs, Select & Textarea</CardTitle>
                <CardDescription>Default, error, and disabled states</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input placeholder="Practice Brand Name (e.g., BrewBox Cafe)" />
                <Input placeholder="Invalid URL" error="Please enter a valid landing page URL." />
                <Select
                  placeholder="Select channel..."
                  defaultValue=""
                  options={[
                    { label: "Google Search Ads", value: "google_ads" },
                    { label: "Meta Ads", value: "meta_ads" },
                    { label: "SEO & Content", value: "seo" },
                  ]}
                />
                <Textarea placeholder="Write your brand positioning statement..." />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Checkbox & Radio Group</CardTitle>
                <CardDescription>Accessible selection controls</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Checkbox
                  label="Include Human-in-the-Loop approval gate"
                  checked={checked}
                  onChange={(e) => setChecked(e.target.checked)}
                />
                <RadioGroup
                  name="channel"
                  value={radio}
                  onValueChange={setRadio}
                  options={[
                    { value: "search", label: "Paid Search (Google Ads)", description: "High-intent keyword capture" },
                    { value: "social", label: "Paid Social (Meta Ads)", description: "Interest & lookalike discovery" },
                  ]}
                />
              </CardContent>
            </Card>
          </div>
        </ContentSection>

        <ContentSection title="3. Navigation, Tabs, Progress & Overlays">
          <Card>
            <CardContent className="space-y-6 pt-6">
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                  <TabsTrigger value="learn">Learn</TabsTrigger>
                  <TabsTrigger value="activity">Practical Activity</TabsTrigger>
                  <TabsTrigger value="assess">Assessment</TabsTrigger>
                </TabsList>
                <TabsContent value="learn">
                  <p className="text-sm text-slate-600">Module Goal, Concepts, Real-World Examples, and Key Takeaways.</p>
                </TabsContent>
                <TabsContent value="activity">
                  <p className="text-sm text-slate-600">Interactive Simulator & Practice Brand workspace.</p>
                </TabsContent>
                <TabsContent value="assess">
                  <p className="text-sm text-slate-600">Concept quiz + rubric validation gate.</p>
                </TabsContent>
              </Tabs>

              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-3">
                  <ProgressBar value={67} label="Course Progress (12 / 18 Modules)" showValue />
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Tooltip content="Opens standard modal dialog">
                      <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
                        Open Modal
                      </Button>
                    </Tooltip>
                    <Button variant="outline" size="sm" onClick={() => setConfirmOpen(true)}>
                      Open Confirmation
                    </Button>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <ProgressRing value={78} label="Mastery Score" />
                  <ProgressRing value={100} label="M01 Complete" />
                </div>
              </div>
            </CardContent>
          </Card>
        </ContentSection>

        <ContentSection title="4. Alerts, Table, Skeleton, Empty & Error States">
          <div className="grid gap-4 md:grid-cols-2">
            <Alert variant="info" title="Sequential Progression">
              Complete Module 01 to unlock Module 02.
            </Alert>
            <Alert variant="success" title="Mastery Passed">
              Module 02 is now unlocked.
            </Alert>
            <Alert variant="warning" title="CRO Warning">
              Forms with more than 4 fields reduce conversion rates.
            </Alert>
            <Alert variant="error" title="Validation Error">
              RSA headline exceeds 30 characters.
            </Alert>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Module</TableHead>
                <TableHead>Phase</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">01. Digital Marketing Fundamentals</TableCell>
                <TableCell>Phase 1</TableCell>
                <TableCell><Badge variant="success">Mastered</Badge></TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">02. Website & Landing Page</TableCell>
                <TableCell>Phase 1</TableCell>
                <TableCell><Badge variant="warning">In Progress</Badge></TableCell>
              </TableRow>
            </TableBody>
          </Table>

          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader><CardTitle>Skeleton Loader</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-20 w-full" />
              </CardContent>
              <CardFooter><span className="text-xs text-slate-400">Loading preview</span></CardFooter>
            </Card>
            <EmptyState
              title="No Submissions Yet"
              description="Complete the practical activity to submit your first deliverable."
              actionLabel="Start Activity"
              onAction={() => toast({ title: "Activity Started" })}
            />
            <ErrorState
              title="Simulation Failed"
              description="Could not reach the backend simulator endpoint."
              onAction={() => toast({ title: "Retrying...", variant: "warning" })}
            />
          </div>
        </ContentSection>

        <Dialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title="Practice Brand Preview"
          description="Modal dialog component using shadcn/ui tokens."
          footer={<Button onClick={() => setDialogOpen(false)}>Close</Button>}
        >
          <p className="text-sm text-slate-600">Press Escape or click outside to close.</p>
        </Dialog>

        <ConfirmationDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Reset Simulator Draft?"
          description="This will clear your unsaved inputs for this session."
          confirmLabel="Reset"
          destructive
          onConfirm={() => toast({ title: "Draft reset", variant: "warning" })}
        />
      </PageContainer>
    </AppLayout>
  )
}
