import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CalendarOff, RefreshCcw } from "lucide-react";

import SundayBookingForm from "@/components/booking/SundayBookingForm";
import TokenCard from "@/components/booking/TokenCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet } from "@/lib/api";
import type { Appointment, CampInfo, User } from "@/lib/types";

export default function Book() {
  const user = useOutletContext<User>();
  const campQuery = useQuery({ queryKey: ["camp"], queryFn: () => apiGet<CampInfo>("/camp") });
  const [booked, setBooked] = useState<Appointment | null>(null);
  const camp = campQuery.data;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 md:px-6 lg:py-12">
      <div className="mb-6 grid gap-1">
        <h1 className="font-heading text-3xl font-bold">Book a Sunday appointment</h1>
        <p className="text-muted-foreground">
          Free checkup, every Sunday. Pick a date, choose a department, get an instant token.
        </p>
      </div>

      {booked ? (
        <TokenCard appointment={booked} camp={camp} onBookAnother={() => setBooked(null)} />
      ) : camp && !camp.booking_enabled ? (
        <Card className="border-primary/20" data-testid="booking-closed-banner">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-lg">
              <CalendarOff className="h-5 w-5 text-primary" /> Bookings are currently closed
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            The organizers have paused new Sunday bookings for now. Please check back soon or contact
            the camp helpdesk.
          </CardContent>
        </Card>
      ) : campQuery.isError ? (
        <Card data-testid="booking-load-error">
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm text-muted-foreground">
              We couldn't load the camp schedule. Please try again.
            </p>
            <Button variant="outline" onClick={() => campQuery.refetch()} data-testid="booking-retry-button">
              <RefreshCcw className="h-4 w-4" /> Retry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <SundayBookingForm user={user} camp={camp} onBooked={setBooked} />
      )}
    </div>
  );
}
