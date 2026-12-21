<script lang="ts">
  import { Button } from "$lib/components/ui/button/index";
  import { Input } from "$lib/components/ui/input/index";
  import Icon from "@iconify/svelte";
  import ImageHeader from "$lib/components/ImageHeader.svelte";
  import * as Alert from "$lib/components/ui/alert/index";
  import { getHours } from "./hours.remote";
  import { onMount } from "svelte";
  import { reveal } from "$lib/reveal";
  import * as Card from "$lib/components/ui/card/index";

  onMount(() => {
    document.title = "Hours";
  });
</script>

<ImageHeader
  imagePath="/stickers_after_workshop.webp"
  title="Your Hours"
  description="Look up your service hours"
  pageTitle="Hours"
/>

<section class="w-full bg-background px-6 py-16 text-foreground">
  <div use:reveal class="mx-auto max-w-xl">
    <form {...getHours.enhance(async ({ submit }) => { await submit(); })}>
      <Card.Root class="w-full">
        <Card.Header>
          <Card.Title class="text-2xl">Enter Your Name</Card.Title>
          <Card.Description>Use the name you registered with.</Card.Description>
        </Card.Header>
        <Card.Content>
          <Input {...getHours.fields.name.as("text")} placeholder="Your name" />
        </Card.Content>
        <Card.Footer>
          <Button
            type="submit"
            size="lg"
            class="w-full"
            disabled={getHours.pending > 0}
          >
            {#if getHours.pending > 0}
              <Icon icon="svg-spinners:ring-resize" data-icon="inline-start" />
              Checking...
            {:else}
              Check my hours
            {/if}
          </Button>
        </Card.Footer>
      </Card.Root>
    </form>

    <!-- States -->
    <div class="mt-8" aria-live="polite">
      {#if getHours.result && !getHours.result.ok}
        <Alert.Root variant="destructive">
          <Icon icon="solar:danger-triangle-bold" class="size-7" />
          <Alert.Title>{getHours.result.error}</Alert.Title>
        </Alert.Root>
      {:else if getHours.result && getHours.result.ok}
        <div
          class="overflow-hidden rounded-2xl bg-foreground text-background shadow-lg"
        >
          <div class="bg-secondary px-6 py-5">
            <h2 class="font-bold-gothic text-3xl text-primary">
              {getHours.result.data.name}
            </h2>
            <p class="mt-1 text-muted-foreground">
              {getHours.result.data.class}, Class of {getHours.result.data
                .grad_year}
            </p>
          </div>
          <div
            class="grid grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0"
          >
            <div class="p-6">
              <div class="text-center">
                <p
                  class="text-sm uppercase tracking-wide text-muted-foreground"
                >
                  All-time hours
                </p>
                <p class="font-bold-gothic mt-1 text-4xl text-primary">
                  {getHours.result.data.all_hours}
                </p>
              </div>
              <div class="mt-4 flex flex-wrap justify-center gap-x-8 gap-y-2">
                <div class="text-center">
                  <p
                    class="text-sm uppercase tracking-wide text-muted-foreground"
                  >
                    Percentile<span class="align-super text-xs">*</span>
                  </p>
                  <p class="mt-1 text-xl font-semibold text-primary">
                    {getHours.result.data.all_time_percentile}%
                  </p>
                </div>
                <div class="text-center">
                  <p
                    class="text-sm uppercase tracking-wide text-muted-foreground"
                  >
                    Ranking
                  </p>
                  <p class="mt-1 text-xl font-semibold text-primary">
                    #{getHours.result.data.all_time_ranking}
                  </p>
                </div>
              </div>
            </div>
            <div class="p-6">
              <div class="text-center">
                <p
                  class="text-sm uppercase tracking-wide text-muted-foreground"
                >
                  Term hours
                </p>
                <p class="font-bold-gothic mt-1 text-4xl text-primary">
                  {getHours.result.data.term_hours}
                </p>
              </div>
              <div class="mt-4 flex flex-wrap justify-center gap-x-8 gap-y-2">
                <div class="text-center">
                  <p
                    class="text-sm uppercase tracking-wide text-muted-foreground"
                  >
                    Percentile<span class="align-super text-xs">*</span>
                  </p>
                  <p class="mt-1 text-xl font-semibold text-primary">
                    {getHours.result.data.term_percentile}%
                  </p>
                </div>
                <div class="text-center">
                  <p
                    class="text-sm uppercase tracking-wide text-muted-foreground"
                  >
                    Ranking
                  </p>
                  <p class="mt-1 text-xl font-semibold text-primary">
                    #{getHours.result.data.term_ranking}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      {/if}
    </div>

    {#if getHours.result?.ok}
      <p class="mt-4 text-center text-sm text-muted-foreground">
        *Percentile and ranking are compared against other members in your
        graduating class with more than 0 recorded hours.
      </p>
    {/if}

    <Alert.Root class="mt-8">
      <Icon icon="solar:info-circle-bold" class="size-7" />
      <Alert.Title>Hours may not be up to date</Alert.Title>
      <Alert.Description>
        Volunteer hours are updated manually, so your latest events may not
        appear yet. It generally takes 1–2 weeks for your event hours to show
        up. If it's been longer than that and something is still missing, reach
        out to us at{" "}
        <a
          href="mailto:jhskeyclub21@gmail.com"
          class="font-medium text-primary underline underline-offset-2 hover:text-primary/80"
        >
          jhskeyclub21@gmail.com
        </a>.
      </Alert.Description>
    </Alert.Root>
  </div>
</section>
