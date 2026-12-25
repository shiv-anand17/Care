import { Link } from "@tanstack/react-router";
import { BadgeCheck, Building2, CalendarPlus, Clock, IdCard, MapPin, Share2 } from "lucide-react";
import { StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import type { DirectoryDoctor } from "@/lib/phase4-mappers";

type DoctorCardProps = { doctor: DirectoryDoctor; onBook: (doctor: DirectoryDoctor) => void };

/** One verified doctor in search results and recommendations. */
export function DoctorCard({ doctor, onBook }: DoctorCardProps) {
  return (
    <li className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-soft transition-shadow hover:shadow-lift">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold">{doctor.name}</h3>
          <p className="text-sm text-primary">{doctor.specialization}</p>
        </div>
        {doctor.verified ? (
          <StatusBadge tone="green">
            <BadgeCheck className="mr-1 size-3.5" />
            Verified
          </StatusBadge>
        ) : (
          <StatusBadge tone="amber">Verification pending</StatusBadge>
        )}
      </div>
      <ul className="mt-4 flex-1 space-y-2 text-sm text-muted-foreground">
        <li className="flex items-center gap-2"><Building2 className="size-4 shrink-0" />{doctor.clinic}</li>
        <li className="flex items-center gap-2"><MapPin className="size-4 shrink-0" />{doctor.area}{doctor.city && doctor.area !== doctor.city ? `, ${doctor.city}` : ""}</li>
        <li className="flex items-center gap-2"><IdCard className="size-4 shrink-0" />Reg. no. {doctor.registrationNumber}</li>
        <li className="flex items-center gap-2"><Clock className="size-4 shrink-0" />{doctor.experienceYears} years · ₹{doctor.fee} per visit</li>
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button onClick={() => onBook(doctor)} className="flex-1">
          <CalendarPlus className="size-4" />
          Book appointment
        </Button>
        {doctor.verified && (
          <Button asChild variant="outline" aria-label={`Share records with ${doctor.name}`}>
            <Link to="/patient/sharing" search={{ doctor: doctor.id }}>
              <Share2 className="size-4" />
              Share
            </Link>
          </Button>
        )}
      </div>
    </li>
  );
}
