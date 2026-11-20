import { Component, DestroyRef, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { switchMap } from 'rxjs';
import { NotificationService } from 'src/app/utilities/notification.service';
import { parseWebAPIErrors } from 'src/app/utilities/utils';
import { ComenziService } from '../../comenzi.service';
import { comenziDTO } from '../comenzi.model';

@Component({
    selector: 'app-comenzi-create',
    templateUrl: './comenzi-create.component.html',
    styleUrls: ['./comenzi-create.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class ComenziCreateComponent implements OnInit {

  private destroyRef = inject(DestroyRef);
  errors: string[] = [];
  private notificationService = inject(NotificationService);
  constructor(private router:Router, private comenziService: ComenziService) { }

  nextNumber: number = 1;
  ngOnInit(): void {
  }

  saveChanges(comenziDTO:comenziDTO){
    // The server assigns the number at save time (the form only shows a preview), so read back the real one.
    this.comenziService.create({...comenziDTO, numar: 0})
    .pipe(
      switchMap(id => this.comenziService.getById(id)),
      takeUntilDestroyed(this.destroyRef))
    .subscribe(comanda=>{
      this.notificationService.showSuccess(`Comanda nr. ${comanda.numar} a fost salvata.`);
      this.router.navigate(['/comenzi'])
    },
    error => {
      console.error('error', error);
      this.errors = parseWebAPIErrors(error);
    });
  }
}
