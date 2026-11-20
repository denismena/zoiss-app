import { Component, DestroyRef, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { switchMap } from 'rxjs';
import { NotificationService } from 'src/app/utilities/notification.service';
import { parseWebAPIErrors } from 'src/app/utilities/utils';
import { OferteService } from '../../oferte.service';
import { oferteDTO } from '../oferte.model';

@Component({
    selector: 'app-oferte-create',
    templateUrl: './oferte-create.component.html',
    styleUrls: ['./oferte-create.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class OferteCreateComponent implements OnInit {

  errors: string[] = [];
  private destroyRef = inject(DestroyRef);
  private notificationService = inject(NotificationService);
  constructor(private router:Router, private oferteService: OferteService) { }

  nextNumber: number = 1;
  ngOnInit(): void {
  }

  saveChanges(oferteDTO:oferteDTO){
    // The server assigns the number at save time (the form only shows a preview), so read back the real one.
    this.oferteService.create({...oferteDTO, numar: 0})
    .pipe(
      switchMap(id => this.oferteService.getById(id)),
      takeUntilDestroyed(this.destroyRef))
    .subscribe(oferta=>{
      this.notificationService.showSuccess(`Oferta nr. ${oferta.numar} a fost salvata.`);
      this.router.navigate(['/oferte'])
    },
    error=> this.errors = parseWebAPIErrors(error));
  }
}
