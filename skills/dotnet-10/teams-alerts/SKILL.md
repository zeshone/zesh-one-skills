---
name: teams-alerts
description: >
  Send operational alerts from .NET 10 services to Microsoft Teams through Workflows webhooks and Adaptive Cards.
  Trigger: When adding Teams notifications, replacing a retired Office 365 connector webhook, building an Adaptive Card alert payload or handling Teams webhook throttling.
license: Apache-2.0
metadata:
  author: Zesh-One
  version: "1.0"
  inspired-by: "https://github.com/ccheney/robust-skills/tree/00695badae7ce0ab5b15de53279891e941f02a8a/skills/teams-adaptive-cards"
  catalog:
    topics: ["observability"]
    descriptionEs: "Se aplica al enviar alertas operativas desde servicios .NET 10 a Microsoft Teams con webhooks de Workflows y Adaptive Cards, respetando los límites de tamaño y de frecuencia."
allowed-tools: Read Edit Write Bash Glob Grep
---

## When to Use

Use for one-way operational alerts (failures, backlog, health changes) posted to a Teams channel or chat.
Apply the [security baseline](../../shared/security/baseline.md); a webhook URL is a credential.
Resilience rules live in [performance](../performance/SKILL.md); background delivery lives in [observability-operations](../observability-operations/SKILL.md).

## Critical Patterns

### Rule 1 — Do: post to a Workflows (Power Automate) webhook; Don't: use an Office 365 connector webhook

Create the flow in the Workflows app from the "When a Teams webhook request is received" trigger (template "Send webhook alerts to a channel").
Office 365 connectors, including connector-based Incoming Webhooks, were retired in May 2026 and no longer post. A URL that stopped working must be recreated as a workflow.
**Why**: Learn states the connector path is retired and names Workflows as the replacement for posting from external services.

### Rule 2 — Do: wrap the card in the message envelope; Don't: post a bare Adaptive Card

```json
{
  "type": "message",
  "attachments": [{
    "contentType": "application/vnd.microsoft.card.adaptive",
    "contentUrl": null,
    "content": {
      "$schema": "http://adaptivecards.io/schemas/adaptive-card.json",
      "type": "AdaptiveCard",
      "version": "1.2",
      "body": [{ "type": "TextBlock", "text": "Queue backlog above threshold", "weight": "Bolder", "wrap": true }],
      "actions": [{ "type": "Action.OpenUrl", "title": "Open dashboard", "url": "https://ops.example.com/queues" }]
    }
  }]
}
```

Send `content` as a JSON object, not a string. Declare the lowest `version` that renders your elements: Teams supports features up to 1.6 (mobile too), and the Learn webhook samples use 1.0 and 1.2.
Validate new layouts in the Adaptive Card Designer and set `wrap: true` on text. Build the payload from a typed record serialized with `System.Text.Json`, never by string concatenation.
**Why**: The workflow trigger expects the `message` + `attachments` shape; a card outside it is rejected or renders as nothing.

### Rule 3 — Do: treat the webhook as a notification channel; Don't: expect interactivity

Use `Action.OpenUrl` (or `Action.ToggleVisibility`) and link to the page that owns the next step.
Learn lists `Action.Submit` as excluded for webhook cards and warns not to assume `Action.Execute` works without a bot. Messages appear under the Workflows bot name and icon; a custom name or icon is not possible.
If a button must change server state or you need app identity, build a Teams bot (a notification bot) instead; a webhook is not a bot.
**Why**: No backend receives clicks, so a Submit button looks active and does nothing.

### Rule 4 — Do: keep the payload under 28 KB and the rate under the limit; Don't: assume a number beyond Learn

Learn: the message size limit is 28 KB (larger payloads error), and more than four requests in one second throttle the connection until the window refreshes. Learn also says exact rate-limit values can change.
Link to logs and traces instead of embedding them. Respect the throttle by batching, not by hoping retries succeed.
**Why**: Teams rejects oversized messages and drops bursts, so alert storms are the usual cause of lost alerts.

### Rule 5 — Do: send through a typed HttpClient from IHttpClientFactory and honor `Retry-After`; Don't: retry past the alert's usefulness

```csharp
builder.Services.AddHttpClient<ITeamsAlertClient, TeamsAlertClient>(c => c.Timeout = Timeout.InfiniteTimeSpan)
    .AddStandardResilienceHandler(o =>
    {
        o.Retry.DisableFor(HttpMethod.Post); // the sender owns retries so Retry-After and the alert TTL decide
        o.AttemptTimeout.Timeout = TimeSpan.FromSeconds(8);
        o.TotalRequestTimeout.Timeout = TimeSpan.FromSeconds(10);
    });
```

On `429`, wait for the `Retry-After` header (seconds or HTTP date); without it use exponential backoff with random jitter and a bounded number of retries. Learn's Teams guidance also retries 412, 502 and 504.
Drop the alert once its time-to-live expires (for example 2 minutes for a paging-style alert) and log the drop; a late alert is noise.
The standard handler retries 429 and 5xx by default and its retry rules apply per HTTP method; see [performance](../performance/SKILL.md).
**Why**: Stacked retries from the handler and the sender multiply delay and requests exactly when Teams is throttling.

### Rule 6 — Do: keep the webhook URL in configuration secrets; Don't: put it in code, logs, cards or source control

Bind it through the options pattern from user-secrets locally and the host's secret store in deployment; the value contains the access signature, so anyone holding it can post.
Redact it in logs (log the host and a hash, never the query string) and rotate by recreating the workflow trigger URL when it leaks or a team member leaves. Add a co-owner to the flow so it is not orphaned.
**Why**: The URL is the only credential; Learn notes workflows belong to owners and become orphaned without co-owners.

### Rule 7 — Do: send from a background queue with deduplication; Don't: call Teams on the request path

Enqueue an alert record into a bounded `Channel<AlertMessage>` consumed by a `BackgroundService` (see [observability-operations](../observability-operations/SKILL.md)); `TryWrite` never throws or blocks the caller, and a failed send is logged, not rethrown.
After you deduplicate by alert key (`service|rule|resource`), aggregate repeats into one card with a count and first/last time, and rate-limit per alert key with `TimeProvider` so a flapping check sends one card per window.
**Why**: Teams being slow or down must not fail a customer request, and an unaggregated incident floods the channel and trips throttling.

### Rule 8 — Do: send only operational facts; Don't: include PII, credentials or card data

Include service, environment, severity, rule name, short message, correlation id and a link. Exclude personal data, tokens, connection strings, payment card numbers and raw exception bodies (use the exception type and a link to the log).
**Why**: Channel members and retention differ from the log store's access control, and a card cannot be recalled reliably.

## Constraints & Tradeoffs

- Learn documents no delivery guarantee for this path; critical paging needs a dedicated paging system, with Teams as a mirror.
- A flow is owned by a user and can be turned off or orphaned; monitor for silence with a daily heartbeat card if the channel matters.
- Posting to private channels is supported by Workflows webhooks; confirm the channel type when creating the flow.
- Legacy MessageCard payloads render but their HTTP POST buttons do not work; convert to Adaptive Cards.

## Anti-Patterns

- Posting to the Teams URL inline in a controller, so a Teams outage becomes a 5xx.
- One card per exception occurrence with no key, window or count.
- Logging the full webhook URL or sending it in an alert body.
- `Action.Submit` buttons on a webhook card, or promising "acknowledge" buttons without a bot.
- Retrying with a fixed delay while ignoring `Retry-After`.

## Progressive Disclosure

- Read [performance](../performance/SKILL.md) before changing timeout, retry or circuit-breaker rules for the sender.
- Read [observability-operations](../observability-operations/SKILL.md) before designing the background queue and shutdown behavior.
- Check the Adaptive Card Designer and the Learn size and rate-limit pages again before relying on a number; Learn says the values may change.

## Resources

- [Create incoming webhooks with Workflows](https://learn.microsoft.com/en-us/microsoftteams/platform/webhooks-and-connectors/how-to/add-incoming-webhook) (retirement, wrapper, 28 KB, four requests per second)
- [Card types and Adaptive Card support in Teams](https://learn.microsoft.com/en-us/microsoftteams/platform/task-modules-and-cards/cards/cards-reference) (schema version 1.6, webhook actions)
- [Rate limiting in Teams](https://learn.microsoft.com/en-us/microsoftteams/platform/bots/how-to/rate-limit) (429, Retry-After, backoff with jitter)
- [Resilient HTTP apps](https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience) · [Adaptive Card Designer](https://adaptivecards.microsoft.com/designer)
- Adapted from: [teams-adaptive-cards](https://github.com/ccheney/robust-skills/tree/00695badae7ce0ab5b15de53279891e941f02a8a/skills/teams-adaptive-cards) (MIT)

## Changelog

- 1.0 (2026-12-16): Initial first-party adaptation of Teams Workflows webhook alerting for .NET 10 services.
