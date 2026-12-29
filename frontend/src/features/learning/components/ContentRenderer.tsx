import { BookOpen, Building2, CheckCircle2, Info, Lightbulb } from "lucide-react"
import { Alert } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { ContentBlock, GuidedPromptItem } from "@/types/learning"

const APPROVED_VIDEO_HOSTS = [
  "https://www.youtube.com/embed/",
  "https://www.youtube-nocookie.com/embed/",
  "https://player.vimeo.com/video/",
]

function isApprovedVideoUrl(url: string): boolean {
  return APPROVED_VIDEO_HOSTS.some((prefix) => url.startsWith(prefix))
}

export function ContentRenderer({
  blocks,
  guidedPrompts,
}: {
  blocks: ContentBlock[]
  guidedPrompts?: GuidedPromptItem[]
}) {
  return (
    <div className="space-y-5">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case "text":
            return (
              <p key={idx} className="text-base leading-relaxed text-slate-700">
                {block.body}
              </p>
            )

          case "heading":
            return block.level === 2 ? (
              <h2 key={idx} className="pt-2 text-xl font-bold text-slate-900">
                {block.text}
              </h2>
            ) : (
              <h3 key={idx} className="pt-1 text-lg font-semibold text-slate-900">
                {block.text}
              </h3>
            )

          case "bullets":
            return (
              <div key={idx} className="space-y-2">
                {block.title && <p className="font-semibold text-slate-900">{block.title}</p>}
                <ul className="list-disc space-y-1.5 pl-6 text-slate-700">
                  {block.items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )

          case "numbered":
            return (
              <div key={idx} className="space-y-2">
                {block.title && <p className="font-semibold text-slate-900">{block.title}</p>}
                <ol className="list-decimal space-y-1.5 pl-6 text-slate-700">
                  {block.items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ol>
              </div>
            )

          case "image":
            return (
              <figure key={idx} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <img src={block.src} alt={block.alt} className="max-h-96 w-full object-contain" />
                {block.caption && (
                  <figcaption className="border-t border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-600">
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            )

          case "video":
            return isApprovedVideoUrl(block.url) ? (
              <div key={idx} className="aspect-video overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                <iframe
                  src={block.url}
                  title={block.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <Alert key={idx} variant="warning" title="Unapproved Video Source">
                Video embed blocked because the URL is not from an approved educational source.
              </Alert>
            )

          case "info_card":
            return (
              <Card key={idx} className="border-sky-200 bg-sky-50/50">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base text-sky-950">
                    <Info className="h-4 w-4 text-sky-600" />
                    {block.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-sky-900">{block.body}</CardContent>
              </Card>
            )

          case "industry_example":
            return (
              <Card key={idx} className="border-emerald-200 bg-emerald-50/60">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base text-emerald-950">
                    <Building2 className="h-4 w-4 text-emerald-600" />
                    Real-World Example: {block.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-emerald-950">{block.scenario}</CardContent>
              </Card>
            )

          case "comparison_table":
            return (
              <Table key={idx}>
                <TableHeader>
                  <TableRow>
                    {block.headers.map((h, i) => (
                      <TableHead key={i}>{h}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {block.rows.map((row, rIdx) => (
                    <TableRow key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <TableCell key={cIdx}>{cell}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )

          case "key_takeaways":
            return (
              <Card key={idx} className="border-blue-200 bg-blue-50/40">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base text-blue-950">
                    <CheckCircle2 className="h-4 w-4 text-blue-600" />
                    Key Takeaways
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc space-y-1.5 pl-5 text-sm text-blue-950">
                    {block.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )

          case "terminology":
            return (
              <Card key={idx}>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BookOpen className="h-4 w-4 text-slate-600" />
                    Important Terminology
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <dl className="divide-y divide-slate-200 text-sm">
                    {block.items.map((term, i) => (
                      <div key={i} className="py-2.5 first:pt-0 last:pb-0">
                        <dt className="font-semibold text-slate-900">{term.term}</dt>
                        <dd className="mt-0.5 text-slate-600">{term.definition}</dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
              </Card>
            )

          case "callout":
            return (
              <Alert
                key={idx}
                variant={block.variant === "warning" ? "warning" : "info"}
                title={block.title}
              >
                {block.body}
              </Alert>
            )
        }
      })}

      {guidedPrompts && guidedPrompts.length > 0 && (
        <Card className="border-slate-200 bg-slate-50/70">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Lightbulb className="h-4 w-4 text-amber-600" />
              Guided Learning Guide
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {guidedPrompts.map((gp, i) => (
              <details key={i} className="rounded-lg border border-slate-200 bg-white p-3">
                <summary className="cursor-pointer font-medium text-slate-900 focus-visible:outline-none">
                  {gp.question}
                </summary>
                <p className="mt-2 text-slate-600">{gp.answer}</p>
              </details>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
